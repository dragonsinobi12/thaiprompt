/**
 * npm run db:seed        → ซิงก์เนื้อหาทางการ (เหมือนตอน build)
 * npm run db:seed:demo   → เพิ่ม "ผู้ใช้ทดสอบ" + กิจกรรมจำลอง (คะแนน/คัดลอก/บุ๊กมาร์ก/XP ย้อนหลัง 14 วัน)
 *                          สำหรับทดสอบหน้า Trending, อันดับ และ Performance test เท่านั้น
 *   ห้ามใช้กับฐานข้อมูลจริงที่เปิดให้คนทั่วไปใช้ (ต้องใส่ --force ถ้า NODE_ENV=production)
 */
import { sql } from "drizzle-orm";
import { getDb } from "../lib/db";
import { bookmarks, postDailyStats, posts, ratings, users, xpEvents } from "../lib/db/schema";
import { syncOfficialContent } from "../lib/db/sync";

const args = new Set(process.argv.slice(2));
const rnd = (n: number) => Math.floor(Math.random() * n);

async function main() {
  const db = await getDb();
  await syncOfficialContent(db, { log: (s) => console.log("[seed]", s) });
  if (!args.has("--demo")) return;
  if (process.env.NODE_ENV === "production" && !args.has("--force")) {
    console.log("ข้าม: ใช้ --demo กับ production ต้องใส่ --force");
    return;
  }
  const N = 12;
  const ids: string[] = [];
  for (let i = 1; i <= N; i++) {
    const [u] = await db
      .insert(users)
      .values({ accountKey: `demo-seed:${i}`, provider: "demo", name: `ผู้ใช้ทดสอบ ${String(i).padStart(2, "0")}`, handle: `tester${i}`, termsAcceptedAt: new Date(), termsVersion: "seed" })
      .onConflictDoUpdate({ target: users.accountKey, set: { lastSeenAt: new Date() } })
      .returning({ id: users.id });
    ids.push(u.id);
  }
  const all = await db.select({ id: posts.id, type: posts.type }).from(posts).where(sql`${posts.status} = 'published'`);
  let r = 0;
  for (const p of all) {
    for (const uid of ids) {
      if (p.type !== "ai" && Math.random() < 0.45) {
        const stars = 3 + rnd(3);
        const ins = await db.insert(ratings).values({ userId: uid, postId: p.id, stars }).onConflictDoNothing().returning();
        if (ins.length) {
          await db.update(posts).set({ ratingSum: sql`${posts.ratingSum} + ${stars}`, ratingCount: sql`${posts.ratingCount} + 1` }).where(sql`${posts.id} = ${p.id}`);
          r++;
        }
      }
      if (Math.random() < 0.2) {
        const ins = await db.insert(bookmarks).values({ userId: uid, postId: p.id }).onConflictDoNothing().returning();
        if (ins.length) await db.update(posts).set({ bookmarkCount: sql`${posts.bookmarkCount} + 1` }).where(sql`${posts.id} = ${p.id}`);
      }
    }
    for (let d = 0; d < 14; d++) {
      const copies = rnd(25);
      const day = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
      await db
        .insert(postDailyStats)
        .values({ postId: p.id, day, copies, views: copies * 3 + rnd(20), bookmarks: rnd(3), ratings: rnd(3) })
        .onConflictDoNothing();
      await db.update(posts).set({ copyCount: sql`${posts.copyCount} + ${copies}` }).where(sql`${posts.id} = ${p.id}`);
    }
  }
  for (const uid of ids) {
    const days = 1 + rnd(14);
    for (let d = 0; d < days; d++) {
      const pts = 5 + rnd(40);
      await db.insert(xpEvents).values({ userId: uid, kind: "seed", points: pts, refKey: `seed-${d}`, createdAt: new Date(Date.now() - d * 86400000) }).onConflictDoNothing();
    }
    await db.execute(sql`update users set xp = (select coalesce(sum(points),0) from xp_events where user_id = ${uid}) where id = ${uid}`);
  }
  console.log(`[seed] demo: ${N} ผู้ใช้ทดสอบ, ${r} คะแนน, สถิติ 14 วันสำหรับ ${all.length} โพสต์`);
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
