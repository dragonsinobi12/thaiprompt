import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb, rowsOf, type DB } from "@/lib/db";
import { users, xpEvents } from "@/lib/db/schema";
import { XP_RULES, type XpKind } from "@/lib/rewards";

const BKK_TODAY = sql`(now() at time zone 'Asia/Bangkok')::date`;

/**
 * ให้ XP แบบกันซ้ำ: (ผู้ใช้, ประเภท, refKey) ได้ครั้งเดียว และเคารพเพดานต่อวัน
 * คืนค่าจำนวน XP ที่ได้จริง (0 ถ้าซ้ำหรือเกินเพดาน)
 */
export async function awardXp(userId: string | null | undefined, kind: XpKind, refKey: string, tx?: DB): Promise<number> {
  if (!userId) return 0;
  const rule = XP_RULES[kind];
  const run = async (db: DB) => {
    if (rule.dailyCap) {
      const r = rowsOf<{ n: number }>(
        await db.execute(sql`
          select count(*)::int as n from xp_events
          where user_id = ${userId} and kind = ${kind}
            and (created_at at time zone 'Asia/Bangkok')::date = ${BKK_TODAY}`),
      );
      if ((r[0]?.n ?? 0) >= rule.dailyCap) return 0;
    }
    const inserted = await db
      .insert(xpEvents)
      .values({ userId, kind, points: rule.points, refKey: refKey.slice(0, 200) })
      .onConflictDoNothing()
      .returning({ id: xpEvents.id });
    if (!inserted.length) return 0;
    await db.update(users).set({ xp: sql`${users.xp} + ${rule.points}` }).where(eq(users.id, userId));
    return rule.points;
  };
  if (tx) return run(tx);
  const db = await getDb();
  return db.transaction((t) => run(t as unknown as DB));
}

export async function xpHistory(userId: string, limit = 20) {
  const db = await getDb();
  return db
    .select({ kind: xpEvents.kind, points: xpEvents.points, createdAt: xpEvents.createdAt })
    .from(xpEvents)
    .where(and(eq(xpEvents.userId, userId)))
    .orderBy(sql`${xpEvents.createdAt} desc`)
    .limit(limit);
}
