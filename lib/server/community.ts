import "server-only";
import { and, count, desc, eq, like, sql } from "drizzle-orm";
import { getDb, rowsOf, type DB } from "@/lib/db";
import { bookmarks, comments, follows, posts, practiceProgress, ratings, rewardClaims, rewards, uploads, users, xpEvents, type User } from "@/lib/db/schema";
import { PRACTICE_TASKS } from "@/lib/data";
import { badgesFor, levelFor } from "@/lib/rewards";
import { TERMS_VERSION } from "@/lib/terms";
import { cache } from "react";
import type { z } from "zod";
import type { profileInput } from "@/lib/validation";
import { ApiError, bad, notFound } from "./http";
import { awardXp } from "./xp";
import { invalidatePosts } from "./cache-tags";

/* ---------------- โปรไฟล์ ---------------- */

/** สถิติโปรไฟล์ทั้งหมดใน query เดียว (เดิมยิง 6 query ทีละตัว — ช้ามากเมื่อฐานข้อมูลอยู่ไกล) */
export async function profileStats(db: DB, userId: string) {
  const [r] = rowsOf<{
    published: number; copies: number; rating_sum: number; rating_count: number; best_r: number | null; best_v: number | null;
    followers: number; following: number; passed: number; cmts: number;
  }>(
    await db.execute(sql`
      with p as (select copy_count, rating_sum, rating_count from posts where author_id = ${userId} and status = 'published'),
           best as (select (rating_sum::float / rating_count) as r, rating_count as v from p where rating_count >= 10 order by 1 desc limit 1)
      select
        (select count(*)::int from p) as published,
        (select coalesce(sum(copy_count),0)::int from p) as copies,
        (select coalesce(sum(rating_sum),0)::int from p) as rating_sum,
        (select coalesce(sum(rating_count),0)::int from p) as rating_count,
        (select r from best) as best_r,
        (select v::int from best) as best_v,
        (select count(*)::int from follows where following_id = ${userId}) as followers,
        (select count(*)::int from follows where follower_id = ${userId}) as following,
        (select count(*)::int from practice_progress where user_id = ${userId} and passed) as passed,
        (select count(*)::int from comments where user_id = ${userId} and status = 'published') as cmts`),
  );
  return {
    published: r?.published ?? 0,
    copies: r?.copies ?? 0,
    avgRating: r?.rating_count ? r.rating_sum / r.rating_count : 0,
    ratingCount: r?.rating_count ?? 0,
    bestPostRating: Number(r?.best_r ?? 0),
    bestPostVotes: r?.best_v ?? 0,
    followers: r?.followers ?? 0,
    following: r?.following ?? 0,
    practicePassed: r?.passed ?? 0,
    comments: r?.cmts ?? 0,
  };
}

/** ผู้ใช้จาก handle — อ่านครั้งเดียวต่อ 1 request (generateMetadata กับตัวหน้าใช้ร่วมกัน) */
export const userByHandle = cache(async (handle: string) => {
  if (!/^[\w.-]{1,40}$/.test(handle)) return null;
  const db = await getDb();
  const [u] = await db.select().from(users).where(eq(users.handle, handle.toLowerCase())).limit(1);
  return u && u.status === "active" ? u : null;
});

export async function getProfile(handle: string, viewerId?: string | null) {
  const db = await getDb();
  const u = await userByHandle(handle);
  if (!u || u.status !== "active") return null;
  const [stats, followRow, claimed] = await Promise.all([
    profileStats(db, u.id),
    viewerId && viewerId !== u.id
      ? db.select().from(follows).where(and(eq(follows.followerId, viewerId), eq(follows.followingId, u.id))).limit(1)
      : Promise.resolve([]),
    db
      .select({ id: rewards.id, title: rewards.title, icon: rewards.icon, kind: rewards.kind })
      .from(rewardClaims)
      .innerJoin(rewards, eq(rewards.id, rewardClaims.rewardId))
      .where(and(eq(rewardClaims.userId, u.id), sql`${rewardClaims.status} in ('approved','fulfilled')`)),
  ]);
  const isFollowing = followRow.length > 0;
  const lvl = levelFor(u.xp);
  return {
    id: u.id,
    name: u.name,
    handle: u.handle,
    image: u.image,
    bio: u.bio,
    profession: u.profession,
    official: u.provider === "system",
    demo: u.provider === "seed",
    frame: u.frame,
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
  if (input.frame !== undefined) {
    if (input.frame !== null) {
      const [own] = await db
        .select({ id: rewardClaims.id })
        .from(rewardClaims)
        .where(and(eq(rewardClaims.userId, user.id), eq(rewardClaims.rewardId, input.frame), sql`${rewardClaims.status} in ('approved','fulfilled')`))
        .limit(1);
      if (!own) throw bad("คุณยังไม่ได้รับกรอบนี้");
    }
    set.frame = input.frame;
  }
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
  // ชื่อ/รูป/กรอบที่แสดงบนการ์ดโพสต์เปลี่ยน → ล้างแคชรายการโพสต์
  if ("name" in set || "image" in set || "frame" in set) invalidatePosts();
  return u;
}

/** ลบบัญชี (สิทธิ์ตาม PDPA): ลบข้อมูลผู้ใช้ทั้งหมด โพสต์ที่เคยเผยแพร่ถูกนำออก */
export async function deleteMe(user: User) {
  const db = await getDb();
  const files = await db.select({ url: uploads.url }).from(uploads).where(and(eq(uploads.ownerId, user.id), like(uploads.url, "https://%")));
  await db.transaction(async (tx) => {
    // ดาว การบันทึก และความคิดเห็นของผู้ใช้หายไปพร้อมบัญชี → ยอดรวมบนโพสต์ของคนอื่นต้องลดตาม
    await tx.execute(sql`update ${posts} set rating_sum = greatest(0, rating_sum - r.stars), rating_count = greatest(0, rating_count - 1) from ${ratings} r where r.post_id = ${posts}.id and r.user_id = ${user.id}`);
    await tx.execute(sql`update ${posts} set bookmark_count = greatest(0, bookmark_count - 1) from ${bookmarks} b where b.post_id = ${posts}.id and b.user_id = ${user.id}`);
    await tx.execute(sql`update ${posts} set comment_count = greatest(0, comment_count - c.n) from (select post_id, count(*)::int as n from ${comments} where user_id = ${user.id} and status = 'published' group by post_id) c where c.post_id = ${posts}.id`);
    await tx.update(posts).set({ status: "removed", authorId: null }).where(eq(posts.authorId, user.id));
    await tx.delete(users).where(eq(users.id, user.id));
  });
  // แถวรูปหายไปกับบัญชีแล้ว ต้องลบไฟล์จริงด้วย ไม่เช่นนั้นงานล้างรายวันจะหาไม่เจอ
  if (files.length && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { del } = await import("@vercel/blob");
      await del(files.map((f) => f.url));
    } catch (e) {
      console.error("[deleteMe] blob delete failed", e);
    }
  }
  invalidatePosts();
}

/** ข้อมูลของผู้ใช้ปัจจุบันสำหรับหน้าเว็บ + ให้ XP เข้าใช้งานรายวัน */
export async function meSummary(user: User & { isAdmin: boolean }) {
  const bkk = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  const db = await getDb();
  if (user.termsAcceptedAt) {
    // ส่วนใหญ่ได้ XP รายวันไปแล้ว → เช็กด้วย query เดียว (ใช้ดัชนี xp_events_once_uq) ก่อนเปิด transaction
    const [done] = await db
      .select({ id: xpEvents.id })
      .from(xpEvents)
      .where(and(eq(xpEvents.userId, user.id), eq(xpEvents.kind, "daily_visit"), eq(xpEvents.refKey, bkk)))
      .limit(1);
    if (!done) await awardXp(user.id, "daily_visit", bkk);
  }
  const [[fresh], practice] = await Promise.all([
    db.select().from(users).where(eq(users.id, user.id)).limit(1),
    db.select().from(practiceProgress).where(eq(practiceProgress.userId, user.id)),
  ]);
  const lvl = levelFor(fresh.xp);
  return {
    id: fresh.id,
    name: fresh.name,
    handle: fresh.handle,
    image: fresh.image,
    bio: fresh.bio,
    profession: fresh.profession,
    provider: fresh.provider,
    frame: fresh.frame,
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
      .select({ id: users.id, name: users.name, handle: users.handle, image: users.image, xp: users.xp, frame: users.frame, provider: users.provider })
      .from(users)
      .where(and(eq(users.status, "active"), sql`${users.provider} <> 'system'`, sql`${users.xp} > 0`))
      .orderBy(desc(users.xp))
      .limit(limit);
    return rows.map(({ provider, ...r }) => ({ ...r, demo: provider === "seed", points: r.xp, level: levelFor(r.xp).level }));
  }
  const days = period === "week" ? 7 : 30;
  const rows = rowsOf<{ id: string; name: string; handle: string; image: string | null; frame: string | null; provider: string; xp: number; points: number }>(
    await db.execute(sql`
      select u.id, u.name, u.handle, u.image, u.frame, u.provider, u.xp, sum(e.points)::int as points
      from ${xpEvents} e join ${users} u on u.id = e.user_id
      where e.created_at > now() - make_interval(days => ${days}) and u.status = 'active' and u.provider <> 'system'
      group by u.id order by points desc, u.xp desc limit ${limit}`),
  );
  return rows.map(({ provider, ...r }) => ({ ...r, demo: provider === "seed", level: levelFor(r.xp).level }));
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
  if (levelFor(fresh.xp).level < r.minLevel) throw bad(`รับรางวัลนี้ได้เมื่อถึงเลเวล ${r.minLevel}`);
  if (r.kind === "sponsored") {
    if ((r.stock ?? 0) <= 0) throw bad("รางวัลนี้ยังไม่เปิดให้รับ (รอผู้สนับสนุน)");
    if (!contact || contact.trim().length < 4) throw bad("ใส่ช่องทางติดต่อเพื่อให้เราส่งรางวัลได้");
  }
  // badge/perk ทั่วไปอนุมัติอัตโนมัติ ส่วน perk ที่ต้องใช้คนดูแล (featured) และ sponsored รอผู้ดูแล
  const needsReview = r.kind === "sponsored" || r.id === "featured-week";
  // ทำทั้งหมดใน transaction เดียว: ลด stock แบบมีเงื่อนไข (stock > 0) + บันทึกการรับ
  // ถ้ากดพร้อมกันหลายคน ฐานข้อมูลล็อกแถวรางวัลให้ทีละคน stock จึงไม่ติดลบและไม่แจกเกินจำนวน
  // ถ้ารับซ้ำ → throw แล้ว transaction ย้อนกลับ stock ที่ลดไปให้อัตโนมัติ
  return db.transaction(async (tx) => {
    const t = tx as unknown as typeof db;
    if (r.kind === "sponsored") {
      const took = await t
        .update(rewards)
        .set({ stock: sql`${rewards.stock} - 1` })
        .where(and(eq(rewards.id, rewardId), sql`${rewards.stock} > 0`))
        .returning({ stock: rewards.stock });
      if (!took.length) throw bad("รางวัลนี้หมดแล้ว");
    }
    const ins = await t
      .insert(rewardClaims)
      .values({ rewardId, userId: user.id, status: needsReview ? "pending" : "approved", contact: r.kind === "sponsored" ? contact!.trim().slice(0, 120) : null })
      .onConflictDoNothing()
      .returning({ id: rewardClaims.id, status: rewardClaims.status });
    if (!ins.length) throw bad("คุณรับรางวัลนี้ไปแล้ว");
    // รางวัลกรอบรูปโปรไฟล์: สวมให้อัตโนมัติทันที (ถอด/เปลี่ยนได้ที่หน้าตั้งค่า)
    if (rewardId.startsWith("frame-") && ins[0].status === "approved") {
      await t.update(users).set({ frame: rewardId }).where(eq(users.id, user.id));
    }
    return ins[0];
  });
}

/** กรอบรูปโปรไฟล์ที่ผู้ใช้ได้รับแล้ว */
export async function ownedFrames(userId: string) {
  const db = await getDb();
  const rows = await db
    .select({ id: rewardClaims.rewardId })
    .from(rewardClaims)
    .where(and(eq(rewardClaims.userId, userId), sql`${rewardClaims.rewardId} like 'frame-%'`, sql`${rewardClaims.status} in ('approved','fulfilled')`));
  return rows.map((r) => r.id);
}
