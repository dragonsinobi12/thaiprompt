import "server-only";
import { and, desc, eq, ilike, inArray, lt, ne, or, sql, type SQL, isNotNull, notInArray } from "drizzle-orm";
import { cache } from "react";
import { getDb, type DB } from "@/lib/db";
import {
  bookmarks,
  commentLikes,
  comments,
  moderationLogs,
  postDailyStats,
  posts,
  ratings,
  reports,
  uploads,
  users,
  type ModerationResult,
  type Post,
  type User,
} from "@/lib/db/schema";
import type { PostComment, PostView } from "@/lib/data";
import { isQualityPost, levelFor } from "@/lib/rewards";
import { moderate, summarize } from "@/lib/moderation";
import { searchPlan } from "@/lib/search";
import type { ListQuery, PostInput } from "@/lib/validation";
import { randomId } from "./crypto";
import { testedWith, textResultIds } from "./evidence";
import { ApiError, bad, forbidden, notFound } from "./http";
import { hit } from "./ratelimit";
import { awardXp } from "./xp";
import { invalidatePosts } from "./cache-tags";

type Viewer = Pick<User, "id"> & { isAdmin?: boolean };

const authorCols = {
  aId: users.id,
  aName: users.name,
  aHandle: users.handle,
  aImage: users.image,
  aXp: users.xp,
  aProvider: users.provider,
  aFrame: users.frame,
};

type Row = Post & { aId: string | null; aName: string | null; aHandle: string | null; aImage: string | null; aXp: number | null; aProvider: string | null; aFrame: string | null };

export function toView(r: Row, extra: { bookmarked?: boolean; myRating?: number; viewer?: Viewer | null } = {}): PostView {
  const mine = !!extra.viewer && r.authorId === extra.viewer.id;
  const privileged = mine || !!extra.viewer?.isAdmin;
  const published = r.publishedAt ?? r.createdAt;
  return {
    id: r.id,
    type: r.type,
    title: r.title,
    body: r.body,
    cat: r.category,
    ai: r.aiTag,
    professions: r.professions ?? [],
    image: r.imageUrl,
    link: r.link,
    pros: r.pros ?? [],
    cons: r.cons ?? [],
    steps: r.steps ?? [],
    difficulty: r.difficulty,
    author: {
      id: r.aId,
      name: r.aName ?? "ผู้ใช้ที่ลบบัญชีแล้ว",
      handle: r.aHandle ?? "",
      image: r.aImage,
      level: levelFor(r.aXp ?? 0).level,
      official: r.aProvider === "system",
      demo: r.aProvider === "seed",
      frame: r.aFrame,
    },
    status: r.status,
    rating: r.ratingCount ? r.ratingSum / r.ratingCount : 0,
    votes: r.ratingCount,
    copies: r.copyCount,
    bookmarks: r.bookmarkCount,
    commentCount: r.commentCount,
    createdAt: published.toISOString(),
    // ต่างกันไม่ถึง 1 นาที = เวลาที่บันทึกตอนเผยแพร่ ไม่ใช่การแก้ไข
    updatedAt: (r.updatedAt.getTime() - published.getTime() > 60_000 ? r.updatedAt : published).toISOString(),
    // ผลทดสอบมีเฉพาะโพสต์ทางการ (โพสต์ของสมาชิกยังไม่มีขั้นตอนทดสอบกลาง)
    tested: r.aProvider === "system" ? testedWith(r.id, r.body) : null,
    bookmarked: !!extra.bookmarked,
    myRating: extra.myRating ?? 0,
    mine,
    ...(privileged ? { moderation: r.moderation, rejectReason: r.rejectReason } : {}),
  };
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`);

/**
 * คะแนนมาแรง = ผลรวมกิจกรรม 14 วันล่าสุดแบบลดน้ำหนักตามวัน (time-decay)
 * คำนวณครั้งเดียวต่อ query (GROUP BY แล้ว join) แทนการคำนวณซ้ำทีละแถว — เร็วขึ้นมากเมื่อโพสต์เยอะ
 */
const trendScores = (db: DB) =>
  db
    .select({
      postId: postDailyStats.postId,
      // ใช้ float8 (เร็วกว่า numeric ราว 2 เท่าเมื่อรวมหลายหมื่นแถว)
      score: sql<number>`sum((${postDailyStats.copies} * 1 + ${postDailyStats.bookmarks} * 3 + ${postDailyStats.ratings} * 2 + ${postDailyStats.views} * 0.05::float8) * power(0.8::float8, ((now() at time zone 'Asia/Bangkok')::date - ${postDailyStats.day})))`.as("score"),
    })
    .from(postDailyStats)
    .where(sql`${postDailyStats.day} > (now() at time zone 'Asia/Bangkok')::date - 14`)
    .groupBy(postDailyStats.postId)
    .as("trend");
export const TREND_SQL = sql<number>`coalesce("trend"."score", 0)`;

// ค่าเฉลี่ยแบบ Bayesian (prior 3 โหวต × 3.5 ดาว = 10.5) — เขียนเป็นค่าคงที่ให้ตรงกับดัชนี posts_rating_idx
const BAYES_SQL = sql<number>`((${posts.ratingSum} + 10.5) / (${posts.ratingCount} + 3.0))`;

async function decorate(db: DB, rows: Row[], viewer?: Viewer | null): Promise<PostView[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  let bm = new Set<string>();
  let my = new Map<string, number>();
  if (viewer) {
    const [b, r] = await Promise.all([
      db.select({ postId: bookmarks.postId }).from(bookmarks).where(and(eq(bookmarks.userId, viewer.id), inArray(bookmarks.postId, ids))),
      db.select({ postId: ratings.postId, stars: ratings.stars }).from(ratings).where(and(eq(ratings.userId, viewer.id), inArray(ratings.postId, ids))),
    ]);
    bm = new Set(b.map((x) => x.postId));
    my = new Map(r.map((x) => [x.postId, x.stars]));
  }
  return rows.map((r) => toView(r, { bookmarked: bm.has(r.id), myRating: my.get(r.id) ?? 0, viewer }));
}

/** จำนวนสมาชิกจริงที่ใช้งานใน 14 วัน ซึ่งถือว่าพอให้อันดับมาแรงสะท้อนการใช้งานจริง */
export const LAUNCH_MEMBERS = 100;

/** ช่วงเปิดตัว = สมาชิกจริงที่ใช้งานล่าสุดยังไม่ถึงเกณฑ์ (ไม่นับบัญชีจำลองและบัญชีทางการ) */
export async function isLaunchPhase(): Promise<boolean> {
  const db = await getDb();
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(and(sql`${users.provider} not in ('seed', 'system', 'demo')`, sql`${users.lastSeenAt} > now() - interval '14 days'`));
  return n < LAUNCH_MEMBERS;
}

/** โพสต์สร้างภาพที่มีรูปผลลัพธ์จริง (ไม่รวม Prompt ในหมวดรูปภาพที่ AI ตอบเป็นข้อความ) */
const isVisual = () => {
  const ok = and(eq(posts.type, "prompt"), eq(posts.category, "รูปภาพ"), isNotNull(posts.imageUrl), notInArray(posts.id, ["-", ...textResultIds()]));
  return sql`(case when ${ok} then 1 else 0 end)`;
};

// นิพจน์เดียวกับดัชนี posts_search_trgm → ใช้ดัชนี trigram ได้
const HAYSTACK = sql`(${posts.title} || ' ' || ${posts.body} || ' ' || ${posts.category} || ' ' || ${posts.aiTag})`;
const contains = (col: SQL | typeof posts.title, forms: string[]) => or(...forms.map((f) => sql`${col} ilike ${`%${escapeLike(f)}%`}`))!;

/**
 * เงื่อนไขค้นหา: มีครบทุกคำในลำดับใดก็ได้ (โพสต์ที่ตรงทั้งวลีมีครบทุกคำอยู่แล้ว จึงไม่ต้องค้นวลีซ้ำ)
 * loose = ใช้เมื่อแบบแรกไม่เจอเลย: ชื่อมีคำใดคำหนึ่ง หรือเนื้อหาขาดไปแค่คำเดียวจากสามคำขึ้นไป
 */
function searchFilter(q: string, loose: boolean) {
  const { phrase, words } = searchPlan(q);
  // คำยาวพบน้อยกว่าคำสั้น ตรวจก่อนจึงตัดโพสต์ที่ไม่ตรงได้เร็ว
  const list = words.length ? [...words].sort((a, b) => b[0].length - a[0].length) : [phrase];
  const every = (l: string[][]) => and(...l.map((w) => contains(HAYSTACK, w)))!;
  const count = (col: SQL | typeof posts.title, weight: number) => list.map((w) => sql`(case when ${contains(col, w)} then ${sql.raw(String(weight))} else 0 end)`);
  const plus = (parts: SQL[]) => sql.join(parts, sql` + `);
  const inTitle = count(posts.title, 10);
  if (loose) {
    const allButOne = list.length > 2 ? list.map((_, i) => every(list.filter((_, j) => j !== i))) : [];
    return { where: or(...list.map((w) => contains(posts.title, w)), ...allButOne)!, rank: desc(plus([...inTitle, ...count(HAYSTACK, 1)])), canLoosen: false };
  }
  return {
    where: every(list),
    // ชื่อตรงทั้งวลี → เนื้อหาตรงทั้งวลี → ที่เหลือเรียงตามจำนวนคำที่อยู่ในชื่อ
    rank: desc(
      list.length === 1 && list[0][0] === phrase[0]
        ? inTitle[0]
        : sql`(case when ${contains(posts.title, phrase)} then 1000 when ${contains(HAYSTACK, phrase)} then 500 else ${plus(inTitle)} end)`,
    ),
    canLoosen: words.length >= 2,
  };
}

/** visualFirst: จัดโพสต์ภาพขึ้นก่อนแล้วจึงเรียงตาม sort — เปลี่ยนเฉพาะลำดับ ไม่แก้ยอดใด ๆ | approx = ไม่มีโพสต์ที่ตรงทุกคำ จึงให้ที่ใกล้เคียงแทน */
export async function listPosts(
  q: ListQuery,
  viewer?: Viewer | null,
  opts: { visualFirst?: boolean; loose?: boolean } = {},
): Promise<{ items: PostView[]; nextCursor: number | null; authorIds?: (string | null)[]; approx?: boolean }> {
  const db = await getDb();
  const where: SQL[] = [];
  let ownView = false;

  if (q.author) {
    const [a] = await db.select({ id: users.id }).from(users).where(eq(users.handle, q.author.toLowerCase())).limit(1);
    if (!a) return { items: [], nextCursor: null };
    where.push(eq(posts.authorId, a.id));
    ownView = !!viewer && viewer.id === a.id;
  }
  // เจ้าของโปรไฟล์เห็นโพสต์ที่รอตรวจ/ถูกปฏิเสธของตัวเองด้วย คนอื่นเห็นเฉพาะที่เผยแพร่
  where.push(ownView ? ne(posts.status, "removed") : eq(posts.status, "published"));

  if (q.tab !== "all") where.push(eq(posts.type, q.tab));

  if (q.cat) where.push(eq(posts.category, q.cat));
  if (q.profession) where.push(sql`${q.profession} = any(${posts.professions})`);
  if (q.tags) {
    for (const t of q.tags.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5)) {
      where.push(or(eq(posts.category, t), eq(posts.aiTag, t), sql`${t} = any(${posts.professions})`)!);
    }
  }
  const search = q.q?.trim() ? searchFilter(q.q, !!opts.loose) : null;
  if (search) where.push(search.where);
  if (q.saved) {
    if (!viewer) return { items: [], nextCursor: null };
    where.push(sql`exists (select 1 from bookmarks b where b.post_id = ${posts.id} and b.user_id = ${viewer.id})`);
  }

  const order =
    q.sort === "new"
      ? [desc(sql`coalesce(${posts.publishedAt}, ${posts.createdAt})`)]
      : q.sort === "rating"
        ? [desc(BAYES_SQL), desc(posts.ratingCount)]
        : q.sort === "trending"
          ? [desc(TREND_SQL), desc(posts.copyCount)]
          : [desc(posts.copyCount), desc(posts.ratingCount)];

  let base = db.select({ ...pickPostColumns(), ...authorCols }).from(posts).leftJoin(users, eq(users.id, posts.authorId)).$dynamic();
  if (q.sort === "trending") {
    const trend = trendScores(db);
    base = base.leftJoin(trend, eq(trend.postId, posts.id));
  }
  const rows = (await base
    .where(and(...where))
    .orderBy(...(opts.visualFirst ? [desc(isVisual())] : []), ...(search && q.sort === "popular" ? [search.rank] : []), ...order, desc(posts.id))
    .limit(q.limit + 1)
    .offset(q.cursor)) as Row[];

  if (!rows.length && search?.canLoosen && !opts.loose) return listPosts(q, viewer, { ...opts, loose: true });
  const more = rows.length > q.limit;
  const page = rows.slice(0, q.limit);
  return { items: await decorate(db, page, viewer), nextCursor: more ? q.cursor + q.limit : null, authorIds: page.map((r) => r.authorId), ...(opts.loose && page.length ? { approx: true } : {}) };
}

/** เติมข้อมูลเฉพาะผู้ชม (บันทึกไว้/ดาวที่ให้/เป็นโพสต์ของฉัน) ให้รายการโพสต์ที่ดึงจากแคชสาธารณะ */
export async function personalize(items: PostView[], authorIds: (string | null)[], viewer: Viewer): Promise<PostView[]> {
  if (!items.length) return items;
  const db = await getDb();
  const ids = items.map((p) => p.id);
  const [b, r] = await Promise.all([
    db.select({ postId: bookmarks.postId }).from(bookmarks).where(and(eq(bookmarks.userId, viewer.id), inArray(bookmarks.postId, ids))),
    db.select({ postId: ratings.postId, stars: ratings.stars }).from(ratings).where(and(eq(ratings.userId, viewer.id), inArray(ratings.postId, ids))),
  ]);
  const bm = new Set(b.map((x) => x.postId));
  const my = new Map(r.map((x) => [x.postId, x.stars]));
  return items.map((p, i) => ({ ...p, bookmarked: bm.has(p.id), myRating: my.get(p.id) ?? 0, mine: authorIds[i] === viewer.id }));
}

function pickPostColumns() {
  return {
    id: posts.id,
    authorId: posts.authorId,
    type: posts.type,
    title: posts.title,
    body: posts.body,
    category: posts.category,
    aiTag: posts.aiTag,
    professions: posts.professions,
    imageUrl: posts.imageUrl,
    link: posts.link,
    pros: posts.pros,
    cons: posts.cons,
    steps: posts.steps,
    difficulty: posts.difficulty,
    status: posts.status,
    moderation: posts.moderation,
    rejectReason: posts.rejectReason,
    reviewedBy: posts.reviewedBy,
    reviewedAt: posts.reviewedAt,
    copyCount: posts.copyCount,
    viewCount: posts.viewCount,
    ratingSum: posts.ratingSum,
    ratingCount: posts.ratingCount,
    bookmarkCount: posts.bookmarkCount,
    commentCount: posts.commentCount,
    createdAt: posts.createdAt,
    updatedAt: posts.updatedAt,
    publishedAt: posts.publishedAt,
  };
}

async function loadRow(db: DB, id: string): Promise<Row | null> {
  const [r] = (await db
    .select({ ...pickPostColumns(), ...authorCols })
    .from(posts)
    .leftJoin(users, eq(users.id, posts.authorId))
    .where(eq(posts.id, id))
    .limit(1)) as Row[];
  return r ?? null;
}

const canSee = (r: Pick<Row, "status" | "authorId">, viewer?: Viewer | null) =>
  r.status === "published" || (!!viewer && (viewer.isAdmin || (r.authorId === viewer.id && r.status !== "removed")));

/** อ่านโพสต์ครั้งเดียวต่อ 1 request (generateMetadata กับตัวหน้าใช้ร่วมกัน) */
const loadRowOnce = cache(async (id: string) => loadRow(await getDb(), id));

export async function getPost(id: string, viewer?: Viewer | null): Promise<PostView | null> {
  if (!/^[a-z0-9]{1,24}$/.test(id)) return null;
  const db = await getDb();
  const r = await loadRowOnce(id);
  if (!r || !canSee(r, viewer)) return null;
  const [v] = await decorate(db, [r], viewer);
  return v;
}

export async function getPublishedRow(db: DB, id: string) {
  const [p] = await db.select().from(posts).where(and(eq(posts.id, id), eq(posts.status, "published"))).limit(1);
  if (!p) throw notFound("ไม่พบโพสต์ หรือโพสต์ยังไม่เผยแพร่");
  return p;
}

const today = () => sql`(now() at time zone 'Asia/Bangkok')::date`;

async function bumpStat(db: DB, postId: string, field: "copies" | "views" | "bookmarks" | "ratings", by = 1) {
  const col = { copies: postDailyStats.copies, views: postDailyStats.views, bookmarks: postDailyStats.bookmarks, ratings: postDailyStats.ratings }[field];
  await db
    .insert(postDailyStats)
    .values({ postId, day: sql`${today()}` as unknown as string, [field]: Math.max(0, by) })
    .onConflictDoUpdate({
      target: [postDailyStats.postId, postDailyStats.day],
      set: { [field]: sql`greatest(0, ${col} + ${by})` },
    });
}

/* ---------------- สร้าง / แก้ไข ---------------- */

async function resolveUpload(db: DB, ownerId: string, uploadId?: string | null) {
  if (!uploadId) return null;
  const [u] = await db.select({ url: uploads.url, ownerId: uploads.ownerId, moderation: uploads.moderation }).from(uploads).where(eq(uploads.id, uploadId)).limit(1);
  if (!u || u.ownerId !== ownerId) throw bad("ไม่พบรูปที่แนบ ลองแนบใหม่อีกครั้ง");
  return u;
}

function moderationText(input: PostInput) {
  const parts = [input.title, input.body];
  if (input.type === "extension") parts.push(...input.pros, ...(input.cons ?? []), ...input.steps);
  return parts.join("\n");
}

/** ตัดช่องว่างและตัวพิมพ์ออกก่อนเทียบ — เว้นวรรคหรือขึ้นบรรทัดใหม่ไม่ทำให้กลายเป็นโพสต์ใหม่ */
export const contentKey = (body: string) => body.toLowerCase().replace(/\s+/g, "");

/**
 * เนื้อหาเดียวกับโพสต์ที่มีอยู่แล้ว (ของใครก็ได้) → ไม่เผยแพร่ทันที ส่งให้ผู้ดูแลตรวจ
 * กันการคัดลอกโพสต์คนอื่นหรือโพสต์ซ้ำเพื่อเก็บ XP · จับได้เฉพาะเนื้อหาที่เหมือนกัน ยังไม่จับการเขียนใหม่ให้คล้าย
 */
async function flagDuplicate(db: DB, body: string, mod: ModerationResult, self?: Pick<Post, "id" | "createdAt">): Promise<ModerationResult> {
  if (mod.decision !== "allow") return mod;
  const [same] = await db
    .select({ id: posts.id })
    .from(posts)
    .where(
      and(
        sql`${posts.status} in ('published', 'pending')`,
        sql`regexp_replace(lower(${posts.body}), '\\s+', '', 'g') = ${contentKey(body)}`,
        // ตอนแก้ไข: เทียบเฉพาะโพสต์ที่มีมาก่อน ไม่เช่นนั้นเจ้าของต้นฉบับจะถูกกักเพราะมีคนอื่นคัดลอกไป
        ...(self ? [ne(posts.id, self.id), lt(posts.createdAt, self.createdAt)] : []),
      ),
    )
    .limit(1);
  if (!same) return mod;
  return {
    ...mod,
    decision: "review",
    reasons: [...mod.reasons, { source: "rule", code: "duplicate", label: "เนื้อหาเหมือนกับโพสต์ที่มีอยู่แล้ว ผู้ดูแลจะช่วยดูว่าโพสต์ซ้ำหรือไม่", severity: "review" }],
  };
}

/** โพสต์ที่ผู้ดูแลเคยไม่อนุมัติ แก้แล้วต้องให้ผู้ดูแลดูอีกครั้ง ไม่กลับขึ้นเว็บเอง */
function flagResubmit(mod: ModerationResult, p: Pick<Post, "status" | "moderation">, user: { isAdmin: boolean }): ModerationResult {
  const before = p.status === "rejected" || (p.status === "pending" && !!(p.moderation as ModerationResult | null)?.reasons.some((r) => r.code === "resubmit"));
  if (!before || user.isAdmin || mod.decision === "block") return mod;
  return {
    ...mod,
    decision: "review",
    reasons: [...mod.reasons, { source: "rule", code: "resubmit", label: "โพสต์นี้เคยไม่ผ่านการตรวจ ผู้ดูแลจะช่วยดูฉบับที่แก้แล้วอีกครั้ง", severity: "review" }],
  };
}

export async function createPost(author: User & { isAdmin: boolean }, input: PostInput) {
  if (input.type === "ai" && !author.isAdmin) throw forbidden("เคล็ดลับ AI สร้างได้เฉพาะผู้ดูแล");
  const db = await getDb();

  // กันโพสต์ซ้ำ: ชื่อ+เนื้อหาเดียวกันจากผู้ใช้คนเดิมภายใน 10 นาที → คืนโพสต์เดิมแทนการสร้างใหม่
  const [dup] = await db
    .select({ id: posts.id, status: posts.status, moderation: posts.moderation })
    .from(posts)
    .where(
      and(
        eq(posts.authorId, author.id),
        eq(posts.title, input.title),
        eq(posts.body, input.body),
        ne(posts.status, "removed"),
        sql`${posts.createdAt} > now() - interval '10 minutes'`,
      ),
    )
    .limit(1);
  if (dup) return { id: dup.id, status: dup.status, moderation: dup.moderation as ModerationResult, duplicate: true };

  const upload = await resolveUpload(db, author.id, input.uploadId);

  const checked = await moderate({
    text: moderationText(input),
    link: input.type === "extension" ? input.link : null,
    priorReasons: upload?.moderation?.reasons.filter((r) => r.severity !== "info"),
  });
  const mod = await flagDuplicate(db, input.body, checked);
  if (mod.decision === "block") {
    throw new ApiError(422, "blocked", "โพสต์นี้ไม่ผ่านการคัดกรองเนื้อหา: " + summarize(mod), { moderation: mod });
  }

  const id = randomId(10);
  const status = mod.decision === "allow" ? "published" : "pending";
  await db.transaction(async (tx) => {
    await tx.insert(posts).values({
      id,
      authorId: author.id,
      type: input.type,
      title: input.title,
      body: input.body,
      category: input.category,
      aiTag: input.aiTag,
      professions: input.professions,
      imageUrl: upload?.url ?? null,
      link: input.type === "extension" ? input.link : null,
      pros: input.type === "extension" ? input.pros : null,
      cons: input.type === "extension" ? input.cons : null,
      steps: input.type === "extension" ? input.steps : null,
      difficulty: input.type === "extension" ? input.difficulty : null,
      status,
      moderation: mod,
      publishedAt: status === "published" ? new Date() : null,
    });
    await tx.insert(moderationLogs).values({ postId: id, actor: "system", action: `auto_${mod.decision}`, detail: mod });
    if (status === "published") await awardXp(author.id, "post_published", id, tx as unknown as DB);
  });
  if (status === "published") invalidatePosts();
  return { id, status, moderation: mod };
}

export async function updatePost(user: User & { isAdmin: boolean }, id: string, input: PostInput) {
  const db = await getDb();
  const [p] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!p || p.status === "removed") throw notFound();
  if (p.authorId !== user.id && !user.isAdmin) throw forbidden();
  if (input.type !== p.type) throw bad("เปลี่ยนประเภทโพสต์ไม่ได้");
  const upload = input.uploadId ? await resolveUpload(db, user.id, input.uploadId) : null;
  // ใช้รูปเดิมต่อ: ผลคัดกรองของรูปนั้นยังมีผล เว้นแต่ผู้ดูแลเคยอนุมัติโพสต์นี้แล้ว
  const approved = p.status === "published" && !!p.reviewedBy;
  const [kept] =
    !upload && !input.removeImage && p.imageUrl && !approved
      ? await db.select({ moderation: uploads.moderation }).from(uploads).where(eq(uploads.url, p.imageUrl)).limit(1)
      : [];
  const checked = await moderate({
    text: moderationText(input),
    link: input.type === "extension" ? input.link : null,
    priorReasons: (upload ?? kept)?.moderation?.reasons.filter((r) => r.severity !== "info"),
  });
  const mod = flagResubmit(await flagDuplicate(db, input.body, checked, p), p, user);
  if (mod.decision === "block") {
    throw new ApiError(422, "blocked", "การแก้ไขนี้ไม่ผ่านการคัดกรองเนื้อหา: " + summarize(mod), { moderation: mod });
  }
  const status = mod.decision === "allow" ? "published" : "pending";
  await db.transaction(async (tx) => {
    await tx
      .update(posts)
      .set({
        title: input.title,
        body: input.body,
        category: input.category,
        aiTag: input.aiTag,
        professions: input.professions,
        ...(upload ? { imageUrl: upload.url } : input.removeImage ? { imageUrl: null } : {}),
        link: input.type === "extension" ? input.link : null,
        pros: input.type === "extension" ? input.pros : null,
        cons: input.type === "extension" ? input.cons : null,
        steps: input.type === "extension" ? input.steps : null,
        difficulty: input.type === "extension" ? input.difficulty : null,
        status,
        moderation: mod,
        rejectReason: null,
        updatedAt: new Date(),
        publishedAt: status === "published" ? (p.publishedAt ?? new Date()) : p.publishedAt,
      })
      .where(eq(posts.id, id));
    await tx.insert(moderationLogs).values({ postId: id, actor: user.id, action: `edit_${mod.decision}`, detail: mod });
    if (status === "published") await awardXp(p.authorId, "post_published", id, tx as unknown as DB);
  });
  invalidatePosts();
  return { id, status, moderation: mod };
}

export async function deletePost(user: User & { isAdmin: boolean }, id: string) {
  const db = await getDb();
  const [p] = await db.select({ authorId: posts.authorId }).from(posts).where(eq(posts.id, id)).limit(1);
  if (!p) throw notFound();
  if (p.authorId !== user.id && !user.isAdmin) throw forbidden();
  await db.update(posts).set({ status: "removed", updatedAt: new Date() }).where(eq(posts.id, id));
  await db.insert(moderationLogs).values({ postId: id, actor: user.id, action: "removed_by_" + (p.authorId === user.id ? "author" : "admin") });
  invalidatePosts();
}

/* ---------------- การโต้ตอบ ---------------- */

export async function ratePost(user: User, id: string, stars: number) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const t = tx as unknown as DB;
    // ล็อกแถวโพสต์ก่อนนับ: กดดาวสองครั้งพร้อมกันต้องนับเป็นหนึ่งคน
    await t.select({ id: posts.id }).from(posts).where(eq(posts.id, id)).for("update");
    const p = await getPublishedRow(t, id);
    if (p.type === "ai") throw bad("เนื้อหาประเภทเคล็ดลับ AI ไม่เปิดให้ให้คะแนน");
    if (p.authorId === user.id) throw bad("ให้คะแนนโพสต์ของตัวเองไม่ได้");
    const [prev] = await t.select({ stars: ratings.stars }).from(ratings).where(and(eq(ratings.userId, user.id), eq(ratings.postId, id))).limit(1);
    await t
      .insert(ratings)
      .values({ userId: user.id, postId: id, stars })
      .onConflictDoUpdate({ target: [ratings.userId, ratings.postId], set: { stars, createdAt: new Date() } });
    const diff = stars - (prev?.stars ?? 0);
    const [u] = await t
      .update(posts)
      .set({ ratingSum: sql`${posts.ratingSum} + ${diff}`, ratingCount: sql`${posts.ratingCount} + ${prev ? 0 : 1}` })
      .where(eq(posts.id, id))
      .returning({ sum: posts.ratingSum, count: posts.ratingCount });
    if (!prev) await bumpStat(t, id, "ratings");
    if (stars >= 4) await awardXp(p.authorId, "rating_received", `${id}:${user.id}`, t);
    if (isQualityPost(u.sum, u.count)) await awardXp(p.authorId, "post_quality", id, t);
    return { rating: u.count ? u.sum / u.count : 0, votes: u.count, myRating: stars };
  });
}

/** saved = ผลที่ต้องการ (บันทึก/เอาออก) ส่งซ้ำได้โดยยอดไม่เพิ่ม · ไม่ระบุ = สลับสถานะ */
export async function toggleBookmark(user: User, id: string, saved?: boolean) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const t = tx as unknown as DB;
    await getPublishedRow(t, id);
    if (saved !== true) {
      const del = await t.delete(bookmarks).where(and(eq(bookmarks.userId, user.id), eq(bookmarks.postId, id))).returning({ p: bookmarks.postId });
      if (del.length) {
        await t.update(posts).set({ bookmarkCount: sql`greatest(0, ${posts.bookmarkCount} - 1)` }).where(eq(posts.id, id));
        await bumpStat(t, id, "bookmarks", -1);
      }
      if (del.length || saved === false) return { bookmarked: false };
    }
    const added = await t.insert(bookmarks).values({ userId: user.id, postId: id }).onConflictDoNothing().returning({ p: bookmarks.postId });
    if (added.length) {
      await t.update(posts).set({ bookmarkCount: sql`${posts.bookmarkCount} + 1` }).where(eq(posts.id, id));
      await bumpStat(t, id, "bookmarks");
    }
    return { bookmarked: true };
  });
}

/** นับการคัดลอก: 1 ครั้ง/ผู้ใช้(หรือ IP แบบ hash)/โพสต์/วัน เพื่อกันการปั๊มยอด */
export async function recordCopy(id: string, actorKey: string) {
  const db = await getDb();
  const p = await getPublishedRow(db, id);
  const first = await hit(`copy:${id}:${actorKey}`, 1, 86400);
  if (!first.ok) return { counted: false, copies: p.copyCount };
  const [u] = await db.update(posts).set({ copyCount: sql`${posts.copyCount} + 1` }).where(eq(posts.id, id)).returning({ c: posts.copyCount });
  await bumpStat(db, id, "copies");
  // เจ้าของโพสต์คัดลอกเองไม่ได้ XP (กันปั๊มแต้ม)
  if (actorKey !== `u:${p.authorId}`) await awardXp(p.authorId, "copy_received", `${id}:${actorKey}:${new Date().toISOString().slice(0, 10)}`);
  return { counted: true, copies: u.c };
}

export async function recordView(id: string, actorKey: string) {
  const db = await getDb();
  const first = await hit(`view:${id}:${actorKey}`, 1, 21600);
  if (!first.ok) return;
  const r = await db.update(posts).set({ viewCount: sql`${posts.viewCount} + 1` }).where(and(eq(posts.id, id), eq(posts.status, "published"))).returning({ id: posts.id });
  if (r.length) await bumpStat(db, id, "views");
}

/* ---------------- ความคิดเห็น ---------------- */

/** ความคิดเห็นเห็นได้เท่ากับตัวโพสต์: โพสต์ที่ลบหรือรอตรวจ คนอื่นเปิดดูความคิดเห็นไม่ได้ */
export async function assertVisible(id: string, viewer?: Viewer | null) {
  const db = await getDb();
  const [p] = await db.select({ status: posts.status, authorId: posts.authorId }).from(posts).where(eq(posts.id, id)).limit(1);
  if (!p || !canSee(p, viewer)) throw notFound("ไม่พบโพสต์");
}

const relTime = (d: Date) => {
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return "เมื่อสักครู่";
  if (s < 3600) return `${Math.floor(s / 60)} นาทีที่แล้ว`;
  if (s < 86400) return `${Math.floor(s / 3600)} ชั่วโมงที่แล้ว`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} วันที่แล้ว`;
  return d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
};

export async function listComments(postId: string, viewer?: Viewer | null): Promise<PostComment[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      status: comments.status,
      createdAt: comments.createdAt,
      userId: comments.userId,
      name: users.name,
      handle: users.handle,
      image: users.image,
      frame: users.frame,
      provider: users.provider,
      likes: sql<number>`(select count(*)::int from ${commentLikes} l where l.comment_id = ${comments.id})`,
      liked: viewer
        ? sql<boolean>`exists (select 1 from ${commentLikes} l where l.comment_id = ${comments.id} and l.user_id = ${viewer.id})`
        : sql<boolean>`false`,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .where(
      and(
        eq(comments.postId, postId),
        viewer ? or(eq(comments.status, "published"), and(eq(comments.status, "pending"), eq(comments.userId, viewer.id))) : eq(comments.status, "published"),
      ),
    )
    .orderBy(desc(comments.createdAt))
    .limit(100);
  return rows.map((c) => ({
    id: c.id,
    who: c.name,
    handle: c.handle,
    image: c.image,
    frame: c.frame,
    demo: c.provider === "seed",
    at: relTime(c.createdAt) + (c.status === "pending" ? " (รอตรวจ)" : ""),
    text: c.body,
    mine: !!viewer && viewer.id === c.userId,
    likes: Number(c.likes) || 0,
    liked: !!c.liked,
  }));
}

export async function addComment(user: User, postId: string, text: string) {
  const db = await getDb();
  await getPublishedRow(db, postId);
  const mod: ModerationResult = await moderate({ text });
  if (mod.decision === "block") throw new ApiError(422, "blocked", "ความคิดเห็นนี้ไม่ผ่านการคัดกรอง: " + summarize(mod));
  const status = mod.decision === "allow" ? "published" : "pending";
  const [c] = await db.insert(comments).values({ postId, userId: user.id, body: text, status, moderation: mod }).returning({ id: comments.id });
  if (status === "published") {
    await db.update(posts).set({ commentCount: sql`${posts.commentCount} + 1` }).where(eq(posts.id, postId));
    await awardXp(user.id, "comment", c.id);
  }
  return { id: c.id, status };
}

/** กดถูกใจคอมเมนต์ / กดซ้ำเพื่อยกเลิก — คืนสถานะล่าสุดและจำนวนถูกใจ */
export async function toggleCommentLike(user: User, commentId: string) {
  const db = await getDb();
  const [c] = await db.select({ id: comments.id, status: comments.status }).from(comments).where(eq(comments.id, commentId)).limit(1);
  if (!c || c.status !== "published") throw notFound("ไม่พบความคิดเห็นนี้");
  const removed = await db
    .delete(commentLikes)
    .where(and(eq(commentLikes.commentId, commentId), eq(commentLikes.userId, user.id)))
    .returning({ id: commentLikes.commentId });
  if (!removed.length) await db.insert(commentLikes).values({ commentId, userId: user.id }).onConflictDoNothing();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(commentLikes).where(eq(commentLikes.commentId, commentId));
  return { liked: !removed.length, likes: Number(n) };
}

export async function deleteComment(user: User & { isAdmin: boolean }, commentId: string) {
  const db = await getDb();
  const [c] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
  if (!c) throw notFound();
  if (c.userId !== user.id && !user.isAdmin) throw forbidden();
  await db.delete(comments).where(eq(comments.id, commentId));
  if (c.status === "published") await db.update(posts).set({ commentCount: sql`greatest(0, ${posts.commentCount} - 1)` }).where(eq(posts.id, c.postId));
}

export async function reportPost(user: User, postId: string, reason: string, detail?: string) {
  const db = await getDb();
  const p = await getPublishedRow(db, postId);
  if (p.authorId === user.id) throw bad("รายงานโพสต์ของตัวเองไม่ได้ ถ้าไม่ต้องการแล้วลบโพสต์ได้เลย");
  const r = await db.insert(reports).values({ postId, reporterId: user.id, reason, detail }).onConflictDoNothing().returning({ id: reports.id });
  return { created: r.length > 0 };
}
