import "server-only";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { getDb, rowsOf, type DB } from "@/lib/db";
import { comments, follows, posts, practiceProgress, rewardClaims, rewards, users, xpEvents, type User } from "@/lib/db/schema";
import { PRACTICE_TASKS } from "@/lib/data";
import { badgesFor, levelFor } from "@/lib/rewards";
import { TERMS_VERSION } from "@/lib/terms";
import type { z } from "zod";
import type { profileInput } from "@/lib/validation";
import { ApiError, bad, notFound } from "./http";
import { awardXp } from "./xp";

/* ---------------- โปรไฟล์ ---------------- */

export async function profileStats(db: DB, userId: string) {
  const [agg] = rowsOf<{ published: number; copies: number; best_rating: number; best_votes: number; rating_sum: number; rating_count: number }>(
    await db.execute(sql`
      select count(*)::int as published,
             coalesce(sum(copy_count),0)::int as copies,
             coalesce(max(case when rating_count >= 1 then rating_sum::float / rating_count end), 0)::float as best_rating,
             coalesce(max(rating_count),0)::int as best_votes,
             coalesce(sum(rating_sum),0)::int as rating_sum,
             coalesce(sum(rating_count),0)::int as rating_count
      from posts where author_id = ${userId} and status = 'published'`),
  );
  const [best] = rowsOf<{ r: number; v: number }>(
    await db.execute(sql`select (rating_sum::float / rating_count) as r, rating_count::int as v from posts
      where author_id = ${userId} and status = 'published' and rating_count >= 10 order by 1 desc limit 1`),
  );
  const [{ followers }] = await db.select({ followers: count() }).from(follows).where(eq(follows.followingId, userId));
  const [{ following }] = await db.select({ following: count() }).from(follows).where(eq(follows.followerId, userId));
  const [{ passed }] = await db.select({ passed: count() }).from(practiceProgress).where(and(eq(practiceProgress.userId, userId), eq(practiceProgress.passed, true)));
  const [{ cmts }] = await db.select({ cmts: count() }).from(comments).where(and(eq(comments.userId, userId), eq(comments.status, "published")));
  return {
    published: agg?.published ?? 0,
    copies: agg?.copies ?? 0,
    avgRating: agg?.rating_count ? agg.rating_sum / agg.rating_count : 0,
    ratingCount: agg?.rating_count ?? 0,
    bestPostRating: best?.r ?? 0,
    bestPostVotes: best?.v ?? 0,
    followers: Number(followers),
    following: Number(following),
    practicePassed: Number(passed),
    comments: Number(cmts),
  };
}

export async function getProfile(handle: string, viewerId?: string | null) {
  const db = await getDb();
  const [u] = await db.select().from(users).where(eq(users.handle, handle.toLowerCase())).limit(1);
  if (!u || u.status !== "active") return null;
  const stats = await profileStats(db, u.id);
  let isFollowing = false;
  if (viewerId && viewerId !== u.id) {
    const [f] = await db.select().from(follows).where(and(eq(follows.followerId, viewerId), eq(follows.followingId, u.id))).limit(1);
    isFollowing = !!f;
  }
  const lvl = levelFor(u.xp);
  const claimed = await db
    .select({ id: rewards.id, title: rewards.title, icon: rewards.icon, kind: rewards.kind })
    .from(rewardClaims)
    .innerJoin(rewards, eq(rewards.id, rewardClaims.rewardId))
    .where(and(eq(rewardClaims.userId, u.id), sql`${rewardClaims.status} in ('approved','fulfilled')`));
  return {
    id: u.id,
    name: u.name,
    handle: u.handle,
    image: u.image,
    bio: u.bio,
    profession: u.profession,
    official: u.provider === "system",
    joinedAt: u.createdAt.toISOString(),
    xp: u.xp,
    level: { level: lvl.level, name: lvl.name, progress: lvl.progress, toNext: lvl.toNext, nextName: lvl.next?.name ?? null },
    stats,
    badges: badgesFor({ xp: u.xp, publishedPosts: stats.published, bestPostRating: stats.bestPostRating, bestPostVotes: stats.bestPostVotes, totalCopies: stats.copies, practicePassed: stats.practicePassed, comments: stats.comments }),
    rewards: claimed,
    isMe: viewerId === u.id,
    isFollowing,
  };
}
export type Profile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

export async function toggleFollow(user: User, handle: string) {
  const db = await getDb();
  const [t] = await db.select({ id: users.id }).from(users).where(eq(users.handle, handle.toLowerCase())).limit(1);
  if (!t) throw notFound("ไม่พบผู้ใช้");
  if (t.id === user.id) throw bad("ติดตามตัวเองไม่ได้");
  const del = await db.delete(follows).where(and(eq(follows.followerId, user.id), eq(follows.followingId, t.id))).returning();
  if (del.length) return { following: false };
  await db.insert(follows).values({ followerId: user.id, followingId: t.id }).onConflictDoNothing();
  return { following: true };
}

export async function updateMe(user: User, input: z.infer<typeof profileInput>) {
  const db = await getDb();
  const set: Partial<typeof users.$inferInsert> = {};
  if (input.name !== undefined) set.name = input.name;
  if (input.bio !== undefined) set.bio = input.bio || null;
  if (input.profession !== undefined) set.profession = input.profession;
  if (input.acceptTerms) {
    set.termsAcceptedAt = new Date();
    set.termsVersion = TERMS_VERSION;
  }
  if (input.handle !== undefined && input.handle !== user.handle) {
    const reserved = ["admin", "thaiprompt", "api", "login", "settings", "me", "system", "support"];
    if (reserved.includes(input.handle)) throw bad("ชื่อผู้ใช้นี้สงวนไว้");
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.handle, input.handle)).limit(1);
    if (taken) throw new ApiError(409, "taken", "ชื่อผู้ใช้นี้มีคนใช้แล้ว");
    set.handle = input.handle;
  }
  if (!Object.keys(set).length) return user;
  const [u] = await db.update(users).set(set).where(eq(users.id, user.id)).returning();
  return u;
}

/** ลบบัญชี (สิทธิ์ตาม PDPA): ลบข้อมูลผู้ใช้ทั้งหมด โพสต์ที่เคยเผยแพร่ถูกนำออก */
export async function deleteMe(user: User) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.update(posts).set({ status: "removed", authorId: null }).where(eq(posts.authorId, user.id));
    await tx.delete(users).where(eq(users.id, user.id));
  });
}

/** ข้อมูลของผู้ใช้ปัจจุบันสำหรับหน้าเว็บ + ให้ XP เข้าใช้งานรายวัน */
export async function meSummary(user: User & { isAdmin: boolean }) {
  const bkk = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  if (user.termsAcceptedAt) await awardXp(user.id, "daily_visit", bkk);
  const db = await getDb();
  const [fresh] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  const lvl = levelFor(fresh.xp);
  const practice = await db.select().from(practiceProgress).where(eq(practiceProgress.userId, user.id));
  return {
    id: fresh.id,
    name: fresh.name,
    handle: fresh.handle,
    image: fresh.image,
    bio: fresh.bio,
    profession: fresh.profession,
    provider: fresh.provider,
    isAdmin: user.isAdmin,
    xp: fresh.xp,
    level: { level: lvl.level, name: lvl.name, progress: lvl.progress, toNext: lvl.toNext, nextName: lvl.next?.name ?? null },
    termsAccepted: !!fresh.termsAcceptedAt && fresh.termsVersion === TERMS_VERSION,
    practice: practice.map((p) => ({ taskId: p.taskId, passed: p.passed, bestScore: p.bestScore })),
  };
}
export type Me = Awaited<ReturnType<typeof meSummary>>;

/* ---------------- อันดับ ---------------- */

export async function leaderboard(period: "week" | "month" | "all", limit = 20) {
  const db = await getDb();
  if (period === "all") {
    const rows = await db
      .select({ id: users.id, name: users.name, handle: users.handle, image: users.image, xp: users.xp })
      .from(users)
      .where(and(eq(users.status, "active"), sql`${users.provider} <> 'system'`, sql`${users.xp} > 0`))
      .orderBy(desc(users.xp))
      .limit(limit);
    return rows.map((r) => ({ ...r, points: r.xp, level: levelFor(r.xp).level }));
  }
  const days = period === "week" ? 7 : 30;
  const rows = rowsOf<{ id: string; name: string; handle: string; image: string | null; xp: number; points: number }>(
    await db.execute(sql`
      select u.id, u.name, u.handle, u.image, u.xp, sum(e.points)::int as points
      from ${xpEvents} e join ${users} u on u.id = e.user_id
      where e.created_at > now() - make_interval(days => ${days}) and u.status = 'active' and u.provider <> 'system'
      group by u.id order by points desc, u.xp desc limit ${limit}`),
  );
  return rows.map((r) => ({ ...r, level: levelFor(r.xp).level }));
}

/* ---------------- โหมดฝึกซ้อม ---------------- */

export async function recordPractice(user: User, taskId: string, score: number) {
  const task = PRACTICE_TASKS.find((t) => t.id === taskId);
  if (!task) throw bad("ไม่พบโจทย์");
  const total = task.rubric.length;
  const s = Math.max(0, Math.min(total, Math.round(score)));
  const passed = s === total;
  const db = await getDb();
  await db
    .insert(practiceProgress)
    .values({ userId: user.id, taskId, bestScore: s, passed, attempts: 1 })
    .onConflictDoUpdate({
      target: [practiceProgress.userId, practiceProgress.taskId],
      set: {
        bestScore: sql`greatest(${practiceProgress.bestScore}, ${s})`,
        passed: sql`${practiceProgress.passed} or ${passed}`,
        attempts: sql`${practiceProgress.attempts} + 1`,
        updatedAt: new Date(),
      },
    });
  const xp = passed ? await awardXp(user.id, "practice_passed", taskId) : 0;
  return { passed, xp };
}

export async function recordEthics(user: User, index: number, correct: boolean) {
  if (!correct) return { xp: 0 };
  return { xp: await awardXp(user.id, "ethics_correct", `q${index}`) };
}

/* ---------------- รางวัล ---------------- */

export async function listRewards(userId?: string | null) {
  const db = await getDb();
  const list = await db.select().from(rewards).where(eq(rewards.active, true)).orderBy(rewards.sort);
  const mine = userId ? await db.select().from(rewardClaims).where(eq(rewardClaims.userId, userId)) : [];
  const by = new Map(mine.map((c) => [c.rewardId, c.status]));
  return list.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    kind: r.kind,
    icon: r.icon,
    minLevel: r.minLevel,
    sponsor: r.sponsor,
    available: r.kind !== "sponsored" || (r.stock ?? 0) > 0,
    claim: by.get(r.id) ?? null,
  }));
}

export async function claimReward(user: User, rewardId: string, contact?: string) {
  const db = await getDb();
  const [r] = await db.select().from(rewards).where(and(eq(rewards.id, rewardId), eq(rewards.active, true))).limit(1);
  if (!r) throw notFound("ไม่พบรางวัล");
  const [fresh] = await db.select({ xp: users.xp }).from(users).where(eq(users.id, user.id)).limit(1);
  if (levelFor(fresh.xp).level < r.minLevel) throw bad(`ต้องถึงเลเวล ${r.minLevel} ก่อนจึงรับรางวัลนี้ได้`);
  if (r.kind === "sponsored") {
    if ((r.stock ?? 0) <= 0) throw bad("รางวัลนี้ยังไม่เปิดให้รับ (รอผู้สนับสนุน)");
    if (!contact || contact.trim().length < 4) throw bad("กรุณาระบุช่องทางติดต่อสำหรับส่งมอบรางวัล");
  }
  // badge/perk ทั่วไปอนุมัติอัตโนมัติ ส่วน perk ที่ต้องใช้คนดูแล (featured) และ sponsored รอผู้ดูแล
  const needsReview = r.kind === "sponsored" || r.id === "featured-week";
  const ins = await db
    .insert(rewardClaims)
    .values({ rewardId, userId: user.id, status: needsReview ? "pending" : "approved", contact: r.kind === "sponsored" ? contact!.trim().slice(0, 120) : null })
    .onConflictDoNothing()
    .returning({ id: rewardClaims.id, status: rewardClaims.status });
  if (!ins.length) throw bad("คุณรับรางวัลนี้ไปแล้ว");
  if (r.kind === "sponsored") await db.update(rewards).set({ stock: sql`${rewards.stock} - 1` }).where(eq(rewards.id, rewardId));
  return ins[0];
}
