import "server-only";
import { invalidatePosts } from "./cache-tags";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { getDb, type DB } from "@/lib/db";
import { comments, errorEvents, moderationLogs, posts, reports, rewardClaims, rewards, users, type User } from "@/lib/db/schema";
import { bad, notFound } from "./http";
import { toView } from "./posts";
import { awardXp } from "./xp";

const authorCols = { aId: users.id, aName: users.name, aHandle: users.handle, aImage: users.image, aXp: users.xp, aProvider: users.provider, aFrame: users.frame };

export async function adminOverview() {
  const db = await getDb();
  const byStatus = await db.select({ status: posts.status, n: count() }).from(posts).groupBy(posts.status);
  const [{ u }] = await db.select({ u: count() }).from(users);
  const [{ r }] = await db.select({ r: count() }).from(reports).where(eq(reports.status, "open"));
  const [{ c }] = await db.select({ c: count() }).from(comments).where(eq(comments.status, "pending"));
  const [{ k }] = await db.select({ k: count() }).from(rewardClaims).where(eq(rewardClaims.status, "pending"));
  const [{ e }] = await db.select({ e: count() }).from(errorEvents).where(eq(errorEvents.resolved, false));
  return {
    users: Number(u),
    posts: Object.fromEntries(byStatus.map((x) => [x.status, Number(x.n)])) as Record<string, number>,
    openReports: Number(r),
    pendingComments: Number(c),
    pendingClaims: Number(k),
    openErrors: Number(e),
    alertsEnabled: !!process.env.ALERT_WEBHOOK_URL,
    cronEnabled: !!process.env.CRON_SECRET,
    openaiEnabled: !!process.env.OPENAI_API_KEY,
    blobEnabled: !!process.env.BLOB_READ_WRITE_TOKEN,
  };
}

export async function adminQueue() {
  const db = await getDb();
  const pending = await db
    .select({ p: posts, ...authorCols })
    .from(posts)
    .leftJoin(users, eq(users.id, posts.authorId))
    .where(eq(posts.status, "pending"))
    .orderBy(posts.createdAt)
    .limit(50);
  const openReports = await db
    .select({
      id: reports.id,
      reason: reports.reason,
      detail: reports.detail,
      createdAt: reports.createdAt,
      postId: reports.postId,
      postTitle: posts.title,
      postStatus: posts.status,
      reporter: users.handle,
    })
    .from(reports)
    .leftJoin(posts, eq(posts.id, reports.postId))
    .leftJoin(users, eq(users.id, reports.reporterId))
    .where(eq(reports.status, "open"))
    .orderBy(desc(reports.createdAt))
    .limit(50);
  const pendingComments = await db
    .select({ id: comments.id, body: comments.body, postId: comments.postId, moderation: comments.moderation, createdAt: comments.createdAt, author: users.handle })
    .from(comments)
    .leftJoin(users, eq(users.id, comments.userId))
    .where(eq(comments.status, "pending"))
    .orderBy(comments.createdAt)
    .limit(50);
  const claims = await db
    .select({ id: rewardClaims.id, status: rewardClaims.status, contact: rewardClaims.contact, createdAt: rewardClaims.createdAt, reward: rewards.title, kind: rewards.kind, user: users.handle, userName: users.name })
    .from(rewardClaims)
    .innerJoin(rewards, eq(rewards.id, rewardClaims.rewardId))
    .innerJoin(users, eq(users.id, rewardClaims.userId))
    .where(// รางวัลที่อนุมัติอัตโนมัติไม่มีอะไรให้ทำ ถ้านำมาด้วยจะดันคำขอที่รอจริงตกคิว
      sql`(${rewardClaims.status} = 'pending' or (${rewardClaims.status} = 'approved' and ${rewards.kind} = 'sponsored'))`)
    .orderBy(rewardClaims.createdAt)
    .limit(50);
  return {
    pending: pending.map(({ p, ...a }) => toView({ ...p, ...a }, { viewer: { id: "admin", isAdmin: true } })),
    reports: openReports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    comments: pendingComments.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
    claims: claims.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
  };
}

async function log(db: DB, admin: User, action: string, target: { postId?: string; commentId?: string }, detail?: unknown) {
  await db.insert(moderationLogs).values({ ...target, actor: admin.id, action, detail: detail ?? null });
}

export async function decidePost(admin: User, id: string, action: "approve" | "reject" | "remove", reason?: string) {
  const db = await getDb();
  const [p] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!p) throw notFound();
  if (action !== "approve" && !reason?.trim()) throw bad("ใส่เหตุผลเพื่อแจ้งผู้โพสต์");
  await db.transaction(async (tx) => {
    const t = tx as unknown as DB;
    if (action === "approve") {
      await t.update(posts).set({ status: "published", publishedAt: p.publishedAt ?? new Date(), reviewedBy: admin.id, reviewedAt: new Date(), rejectReason: null }).where(eq(posts.id, id));
      await awardXp(p.authorId, "post_published", id, t);
    } else {
      await t
        .update(posts)
        .set({ status: action === "reject" ? "rejected" : "removed", reviewedBy: admin.id, reviewedAt: new Date(), rejectReason: reason!.trim().slice(0, 300) })
        .where(eq(posts.id, id));
    }
    await log(t, admin, `admin_${action}`, { postId: id }, { reason });
  });
  invalidatePosts();
}

export async function decideComment(admin: User, id: string, action: "approve" | "hide") {
  const db = await getDb();
  const [c] = await db.select().from(comments).where(eq(comments.id, id)).limit(1);
  if (!c) throw notFound();
  // เปลี่ยนเฉพาะเมื่อสถานะยังเป็นค่าที่อ่านมา กดซ้ำพร้อมกันจึงไม่นับยอดซ้ำ
  const changed = await db
    .update(comments)
    .set({ status: action === "approve" ? "published" : "hidden" })
    .where(and(eq(comments.id, id), eq(comments.status, c.status)))
    .returning({ id: comments.id });
  if (!changed.length) return;
  if (action === "approve" && c.status !== "published") {
    await db.update(posts).set({ commentCount: sql`${posts.commentCount} + 1` }).where(eq(posts.id, c.postId));
    await awardXp(c.userId, "comment", c.id);
  }
  if (action === "hide" && c.status === "published") {
    await db.update(posts).set({ commentCount: sql`greatest(0, ${posts.commentCount} - 1)` }).where(eq(posts.id, c.postId));
  }
  await log(db, admin, `comment_${action}`, { commentId: id });
}

export async function resolveReport(admin: User, id: string, action: "dismiss" | "remove_post", reason?: string) {
  const db = await getDb();
  const [r] = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!r) throw notFound();
  if (action === "remove_post" && r.postId) {
    await decidePost(admin, r.postId, "remove", reason || `ถูกรายงาน: ${r.reason}`);
    // ปิดรายงานทุกอันของโพสต์นี้ และให้ XP ผู้รายงานที่ถูกต้อง
    const all = await db.update(reports).set({ status: "resolved", resolvedBy: admin.id }).where(and(eq(reports.postId, r.postId), eq(reports.status, "open"))).returning();
    for (const x of all) await awardXp(x.reporterId, "report_confirmed", x.id);
  } else {
    await db.update(reports).set({ status: "dismissed", resolvedBy: admin.id }).where(eq(reports.id, id));
  }
}

export async function decideClaim(admin: User, id: string, action: "approve" | "reject" | "fulfil") {
  const db = await getDb();
  const status = action === "approve" ? "approved" : action === "reject" ? "rejected" : "fulfilled";
  // ส่งมอบแล้ว → ลบช่องทางติดต่อทิ้ง (เก็บข้อมูลเท่าที่จำเป็น)
  const [c] = await db
    .update(rewardClaims)
    .set({ status, updatedAt: new Date(), ...(action !== "approve" ? { contact: null } : {}) })
    // อนุมัติ/ปฏิเสธได้เฉพาะคำขอที่รออยู่ ส่งมอบได้เฉพาะที่อนุมัติแล้ว — กดซ้ำจึงไม่คืนจำนวนรางวัลเกิน
    .where(and(eq(rewardClaims.id, id), eq(rewardClaims.status, action === "fulfil" ? "approved" : "pending")))
    .returning();
  if (!c) throw notFound("ไม่พบคำขอนี้ หรือจัดการไปแล้ว");
  if (action === "reject") {
    const [r] = await db.select().from(rewards).where(eq(rewards.id, c.rewardId)).limit(1);
    if (r?.kind === "sponsored") await db.update(rewards).set({ stock: sql`${rewards.stock} + 1` }).where(eq(rewards.id, r.id));
  }
}

export async function setUserStatus(admin: User, handle: string, status: "active" | "banned") {
  const db = await getDb();
  const [u] = await db.update(users).set({ status }).where(and(eq(users.handle, handle), sql`${users.provider} <> 'system'`)).returning({ id: users.id });
  if (!u) throw notFound("ไม่พบผู้ใช้");
  if (status === "banned") await db.update(posts).set({ status: "removed" }).where(and(eq(posts.authorId, u.id), eq(posts.status, "pending")));
  await log(db, admin, `user_${status}`, {}, { handle });
  invalidatePosts();
}

export async function recentLogs(limit = 30) {
  const db = await getDb();
  const rows = await db.select().from(moderationLogs).orderBy(desc(moderationLogs.createdAt)).limit(limit);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

/**
 * ตรวจเนื้อหาที่เผยแพร่ไปแล้วซ้ำด้วยกฎล่าสุด (ใช้หลังเพิ่ม/แก้กฎใน Knowledge Base)
 * - โพสต์/ความคิดเห็นที่ไม่ผ่าน → ย้ายกลับเข้าคิว "รอตรวจ" ให้ผู้ดูแลตัดสิน (ไม่ลบทิ้งเอง)
 * - ข้ามรายการที่ผู้ดูแลเคยอนุมัติด้วยตนเองแล้ว
 * - ใช้เฉพาะชั้นกฎ (เร็ว ไม่เสียค่า API)
 */
export async function rescanPublished(admin: User) {
  const { checkRules } = await import("@/lib/moderation/rules");
  const { decide } = await import("@/lib/moderation");
  const db = await getDb();
  const now = new Date().toISOString();

  const ps = await db
    .select({ id: posts.id, title: posts.title, body: posts.body, pros: posts.pros, cons: posts.cons, steps: posts.steps, reviewedBy: posts.reviewedBy })
    .from(posts)
    .where(eq(posts.status, "published"));
  const flaggedPosts: { id: string; title: string; reasons: string[] }[] = [];
  for (const p of ps) {
    if (p.reviewedBy) continue;
    const text = [p.title, p.body, ...(p.pros ?? []), ...(p.cons ?? []), ...(p.steps ?? [])].join("\n");
    const reasons = checkRules(text);
    const decision = decide(reasons);
    if (decision === "allow") continue;
    await db.transaction(async (tx) => {
      const t = tx as unknown as DB;
      await t.update(posts).set({ status: "pending", moderation: { decision, reasons, ai: null, checkedAt: now } }).where(eq(posts.id, p.id));
      await log(t, admin, "rescan_to_pending", { postId: p.id }, { decision, reasons: reasons.map((r) => r.code) });
    });
    flaggedPosts.push({ id: p.id, title: p.title, reasons: reasons.map((r) => r.label) });
  }

  const cs = await db
    .select({ id: comments.id, body: comments.body, postId: comments.postId })
    .from(comments)
    .where(and(eq(comments.status, "published"), sql`not exists (select 1 from moderation_logs l where l.comment_id = ${comments.id} and l.action = 'comment_approve')`));
  let flaggedComments = 0;
  for (const c of cs) {
    const reasons = checkRules(c.body);
    const decision = decide(reasons);
    if (decision === "allow") continue;
    await db.update(comments).set({ status: "pending", moderation: { decision, reasons, ai: null, checkedAt: now } }).where(eq(comments.id, c.id));
    await db.update(posts).set({ commentCount: sql`greatest(0, ${posts.commentCount} - 1)` }).where(eq(posts.id, c.postId));
    await log(db, admin, "rescan_comment_to_pending", { commentId: c.id }, { decision, reasons: reasons.map((r) => r.code) });
    flaggedComments++;
  }
  if (flaggedPosts.length) invalidatePosts();
  return { scannedPosts: ps.length, scannedComments: cs.length, flaggedPosts, flaggedComments };
}
