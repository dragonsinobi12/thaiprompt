/**
 * โครงสร้างฐานข้อมูล ThaiPrompt (PostgreSQL / Neon) — Drizzle ORM
 *
 * หลักการ
 * - ใช้ตาราง posts ตารางเดียวสำหรับเนื้อหาทั้ง 3 ประเภท (prompt / extension / ai) แยกด้วยคอลัมน์ type
 * - ผู้ใช้เก็บข้อมูลขั้นต่ำ: account_key (HMAC ของ provider + id ที่ provider ให้มา) ชื่อที่แสดง และรูปโปรไฟล์
 *   ไม่เก็บอีเมล ไม่เก็บ access/refresh token
 * - ตัวนับ (copy/rating/bookmark/comment) เก็บแบบ denormalized ใน posts เพื่อลดภาระการ query หน้าฟีด
 * - สถิติรายวัน (post_daily_stats) ใช้คำนวณ Trending แบบ time-decay
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountKey: text("account_key").notNull(),
    provider: text("provider").notNull(),
    name: text("name").notNull(),
    handle: text("handle").notNull(),
    image: text("image"),
    bio: text("bio"),
    profession: text("profession"),
    role: text("role").$type<"user" | "admin">().notNull().default("user"),
    status: text("status").$type<"active" | "banned">().notNull().default("active"),
    xp: integer("xp").notNull().default(0),
    /** กรอบรูปโปรไฟล์ที่สวมอยู่ (id ของรางวัล เช่น frame-sprout) */
    frame: text("frame"),
    termsVersion: text("terms_version"),
    termsAcceptedAt: ts("terms_accepted_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("users_account_key_uq").on(t.accountKey),
    uniqueIndex("users_handle_uq").on(t.handle),
    index("users_xp_idx").on(t.xp),
  ],
);

export type PostStatus = "published" | "pending" | "rejected" | "removed";
/** extension = Skill ของ AI (คงชื่อเดิมในฐานข้อมูลไว้ ไม่ต้องย้ายข้อมูล) */
export type PostType = "prompt" | "extension" | "ai";

export interface ModerationReason {
  source: "rule" | "ai" | "admin";
  code: string;
  label: string;
  severity: "block" | "review" | "info";
  law?: string;
  excerpt?: string;
  score?: number;
}
export interface ModerationResult {
  decision: "allow" | "review" | "block";
  reasons: ModerationReason[];
  ai: { provider: string; model: string; flagged: boolean; topCategories: { name: string; score: number }[] } | null;
  aiError?: string;
  checkedAt: string;
}

export const posts = pgTable(
  "posts",
  {
    id: text("id").primaryKey(),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    type: text("type").$type<PostType>().notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    category: text("category").notNull(),
    aiTag: text("ai_tag").notNull(),
    professions: text("professions").array().notNull().default(sql`'{}'::text[]`),
    imageUrl: text("image_url"),
    link: text("link"),
    pros: text("pros").array(),
    cons: text("cons").array(),
    steps: text("steps").array(),
    difficulty: smallint("difficulty"),
    status: text("status").$type<PostStatus>().notNull().default("pending"),
    moderation: jsonb("moderation").$type<ModerationResult>(),
    rejectReason: text("reject_reason"),
    reviewedBy: uuid("reviewed_by"),
    reviewedAt: ts("reviewed_at"),
    copyCount: integer("copy_count").notNull().default(0),
    viewCount: integer("view_count").notNull().default(0),
    ratingSum: integer("rating_sum").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    bookmarkCount: integer("bookmark_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
    publishedAt: ts("published_at"),
  },
  (t) => [
    index("posts_status_published_idx").on(t.status, t.publishedAt),
    index("posts_status_type_idx").on(t.status, t.type),
    index("posts_author_idx").on(t.authorId, t.createdAt),
    index("posts_category_idx").on(t.category),
    index("posts_professions_gin").using("gin", t.professions),
    /* ---- ดัชนีเพื่อประสิทธิภาพ (ดู docs/PERFORMANCE_TEST.md) ---- */
    // ค้นหาข้อความภาษาไทย/อังกฤษแบบ "มีคำนี้อยู่ตรงไหนก็ได้" (ILIKE '%คำ%') ด้วย trigram แทนการอ่านทุกแถว
    index("posts_search_trgm").using("gin", sql`(${t.title} || ' ' || ${t.body} || ' ' || ${t.category} || ' ' || ${t.aiTag}) gin_trgm_ops`),
    // เรียงฟีด: ยอดนิยม / ล่าสุด / คะแนนสูง — อ่านตามลำดับดัชนีแล้วหยุดที่ 12 แถว ไม่ต้องเรียงทั้งตาราง
    index("posts_popular_idx").on(t.copyCount.desc().nullsFirst(), t.ratingCount.desc().nullsFirst(), t.id.desc().nullsFirst()).where(sql`${t.status} = 'published'`),
    index("posts_new_idx").on(sql`coalesce(${t.publishedAt}, ${t.createdAt}) desc`, t.id.desc().nullsFirst()).where(sql`${t.status} = 'published'`),
    index("posts_rating_idx").on(sql`((${t.ratingSum} + 10.5) / (${t.ratingCount} + 3.0)) desc`, t.ratingCount.desc().nullsFirst(), t.id.desc().nullsFirst()).where(sql`${t.status} = 'published'`),
  ],
);

export const ratings = pgTable(
  "ratings",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    stars: smallint("stars").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] }), index("ratings_post_idx").on(t.postId)],
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    status: text("status").$type<"published" | "pending" | "hidden">().notNull().default("published"),
    moderation: jsonb("moderation").$type<ModerationResult>(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("comments_post_idx").on(t.postId, t.createdAt), index("comments_user_idx").on(t.userId, t.createdAt)],
);

/** การกดถูกใจคอมเมนต์ (กดซ้ำ = ยกเลิก) */
export const commentLikes = pgTable(
  "comment_likes",
  {
    commentId: uuid("comment_id").notNull().references(() => comments.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] })],
);

export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    followingId: uuid("following_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.followerId, t.followingId] }), index("follows_following_idx").on(t.followingId)],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: text("post_id").references(() => posts.id, { onDelete: "cascade" }),
    commentId: uuid("comment_id").references(() => comments.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    detail: text("detail"),
    status: text("status").$type<"open" | "resolved" | "dismissed">().notNull().default("open"),
    resolvedBy: uuid("resolved_by"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("reports_status_idx").on(t.status, t.createdAt), uniqueIndex("reports_once_uq").on(t.reporterId, t.postId)],
);

export const postDailyStats = pgTable(
  "post_daily_stats",
  {
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    copies: integer("copies").notNull().default(0),
    views: integer("views").notNull().default(0),
    bookmarks: integer("bookmarks").notNull().default(0),
    ratings: integer("ratings").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.postId, t.day] }), index("post_daily_stats_day_idx").on(t.day)],
);

export const xpEvents = pgTable(
  "xp_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    points: integer("points").notNull(),
    refKey: text("ref_key").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("xp_events_once_uq").on(t.userId, t.kind, t.refKey),
    index("xp_events_user_time_idx").on(t.userId, t.createdAt),
    index("xp_events_time_idx").on(t.createdAt),
  ],
);

export const practiceProgress = pgTable(
  "practice_progress",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    taskId: text("task_id").notNull(),
    bestScore: smallint("best_score").notNull().default(0),
    passed: boolean("passed").notNull().default(false),
    attempts: integer("attempts").notNull().default(0),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.taskId] })],
);

export const rewards = pgTable("rewards", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  kind: text("kind").$type<"badge" | "perk" | "sponsored">().notNull(),
  icon: text("icon").notNull().default("gift"),
  minLevel: integer("min_level").notNull().default(1),
  stock: integer("stock"),
  sponsor: text("sponsor"),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const rewardClaims = pgTable(
  "reward_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    rewardId: text("reward_id").notNull().references(() => rewards.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    status: text("status").$type<"pending" | "approved" | "rejected" | "fulfilled">().notNull().default("pending"),
    /** ช่องทางติดต่อเฉพาะรางวัลจากผู้สนับสนุน — ลบทิ้งเมื่อส่งมอบแล้ว */
    contact: text("contact"),
    note: text("note"),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("reward_claims_once_uq").on(t.userId, t.rewardId), index("reward_claims_status_idx").on(t.status)],
);

export const moderationLogs = pgTable(
  "moderation_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: text("post_id"),
    commentId: uuid("comment_id"),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    detail: jsonb("detail"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("moderation_logs_post_idx").on(t.postId, t.createdAt)],
);

/** รูปที่อัปโหลด — ถ้ามี Vercel Blob จะเก็บเฉพาะ URL, ถ้าไม่มีจะเก็บไบต์ไว้ในคอลัมน์ data */
export const uploads = pgTable(
  "uploads",
  {
    id: text("id").primaryKey(),
    ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    mime: text("mime").notNull(),
    bytes: integer("bytes").notNull(),
    data: bytea("data"),
    moderation: jsonb("moderation").$type<ModerationResult>(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("uploads_owner_idx").on(t.ownerId, t.createdAt)],
);

/** ตัวจำกัดอัตราการเรียก (fixed window) ที่ใช้ได้ข้ามหลาย serverless instance */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: ts("window_start").notNull(),
  count: integer("count").notNull(),
});

/**
 * บัญชีกิจกรรมจำลอง (ข้อมูลทดสอบจากหน้า /admin): จำนวนคัดลอก/วิว/บันทึก/ดาวที่ "เพิ่มเข้าไป" ในแต่ละโพสต์ต่อวัน
 * ใช้หักคืนให้ตัวเลขของโพสต์จริงกลับเป็นค่าเดิมเมื่อกด "ลบข้อมูลทดสอบ"
 */
export const demoLedger = pgTable(
  "demo_ledger",
  {
    postId: text("post_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    copies: integer("copies").notNull().default(0),
    views: integer("views").notNull().default(0),
    bookmarks: integer("bookmarks").notNull().default(0),
    ratings: integer("ratings").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.postId, t.day] })],
);

/**
 * ข้อผิดพลาดของระบบ (error monitoring) — รวมข้อผิดพลาดซ้ำเป็นแถวเดียวด้วย fingerprint และนับจำนวนครั้ง
 * แหล่งที่มา: api (500 จาก API), render (instrumentation onRequestError), client (เบราว์เซอร์), cron
 */
export const errorEvents = pgTable(
  "error_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fingerprint: text("fingerprint").notNull(),
    source: text("source").notNull(),
    message: text("message").notNull(),
    stack: text("stack"),
    path: text("path"),
    method: text("method"),
    count: integer("count").notNull().default(1),
    resolved: boolean("resolved").notNull().default(false),
    firstSeen: ts("first_seen").notNull().defaultNow(),
    lastSeen: ts("last_seen").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("error_events_fp_uq").on(t.fingerprint), index("error_events_last_idx").on(t.resolved, t.lastSeen)],
);

export type User = typeof users.$inferSelect;
export type Post = typeof posts.$inferSelect;
