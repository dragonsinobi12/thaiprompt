import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb, rowsOf, type DB } from "@/lib/db";
import { bookmarks, commentLikes, comments, demoLedger, follows, postDailyStats, posts, ratings, users } from "@/lib/db/schema";
import { DEMO_AUDIENCE, DEMO_BIO_NOTE, DEMO_COMMENTS, DEMO_CREATORS, DEMO_POSTS, DEMO_PROVIDER } from "@/lib/demo/data";
import { TERMS_VERSION } from "@/lib/terms";
import { invalidatePosts } from "./cache-tags";

/**
 * ข้อมูลทดสอบ (Demo) — สร้าง/ลบได้จากหน้า /admin
 * - ผู้ใช้จำลองใช้ provider = "seed" ทุกบัญชี (หน้าเว็บแสดงป้าย "บัญชีจำลอง")
 * - กิจกรรมเทน้ำหนักไปที่ Prompt สร้างภาพ เพื่อทดสอบว่าโพสต์รูปขึ้นอันดับต้น ๆ
 * - ยอดคัดลอก/วิวที่เพิ่มให้โพสต์จริงถูกบันทึกใน demo_ledger แล้วหักคืนตอนลบ ตัวเลขของโพสต์จริงจึงกลับเป็นค่าเดิม
 */

/** สุ่มแบบกำหนด seed — สร้างกี่ครั้งก็ได้ข้อมูลชุดเดียวกัน */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const bkkDay = (daysAgo: number) => new Date(Date.now() + 7 * 3600_000 - daysAgo * 86400_000).toISOString().slice(0, 10);
const ago = (days: number, r: () => number) => new Date(Date.now() - days * 86400_000 - Math.floor(r() * 20) * 3600_000);

export async function demoStatus() {
  const db = await getDb();
  const [u] = rowsOf<{ users: number; posts: number; withImage: number; ledger: number }>(
    await db.execute(sql`
      select
        (select count(*)::int from ${users} where provider = ${DEMO_PROVIDER}) as users,
        (select count(*)::int from ${posts} p join ${users} u on u.id = p.author_id where u.provider = ${DEMO_PROVIDER}) as posts,
        (select count(*)::int from ${posts} p join ${users} u on u.id = p.author_id where u.provider = ${DEMO_PROVIDER} and p.image_url is not null) as "withImage",
        (select count(*)::int from ${demoLedger}) as ledger`),
  );
  return { ...u, plannedPosts: DEMO_POSTS.length, plannedUsers: DEMO_CREATORS.length + DEMO_AUDIENCE.length, postIds: DEMO_POSTS.map((p) => p.id) };
}

/** ลบข้อมูลทดสอบทั้งหมด และคืนตัวเลขของโพสต์จริงให้เท่ากับก่อนสร้าง */
export async function clearDemo(dbIn?: DB) {
  const db = dbIn ?? (await getDb());
  const before = await demoStatus();
  await db.transaction(async (tx) => {
    const t = tx as unknown as DB;
    // 1) หักยอดคัดลอก/วิว/สถิติรายวันที่ข้อมูลทดสอบเพิ่มให้ (เฉพาะโพสต์ที่ยังอยู่)
    await t.execute(sql`
      update ${posts} p set copy_count = greatest(0, p.copy_count - l.copies), view_count = greatest(0, p.view_count - l.views)
      from (select post_id, sum(copies)::int copies, sum(views)::int views from ${demoLedger} group by post_id) l
      where l.post_id = p.id`);
    await t.execute(sql`
      update ${postDailyStats} s set
        copies = greatest(0, s.copies - l.copies), views = greatest(0, s.views - l.views),
        bookmarks = greatest(0, s.bookmarks - l.bookmarks), ratings = greatest(0, s.ratings - l.ratings)
      from ${demoLedger} l where l.post_id = s.post_id and l.day = s.day`);
    // 2) ลบโพสต์ของผู้ใช้จำลอง แล้วลบผู้ใช้จำลอง (ดาว/บันทึก/คอมเมนต์/การติดตามของพวกเขาถูกลบตาม)
    await t.execute(sql`delete from ${posts} where author_id in (select id from ${users} where provider = ${DEMO_PROVIDER})`);
    await t.delete(users).where(eq(users.provider, DEMO_PROVIDER));
    // 3) นับตัวเลขดาว/บันทึก/คอมเมนต์ของทุกโพสต์ใหม่จากข้อมูลที่เหลือจริง
    await recount(t);
    await t.delete(demoLedger);
  });
  invalidatePosts();
  return { removedUsers: before.users, removedPosts: before.posts };
}

async function recount(t: DB) {
  await t.execute(sql`
    update ${posts} p set
      rating_sum = coalesce(r.s, 0), rating_count = coalesce(r.c, 0),
      bookmark_count = coalesce(b.c, 0), comment_count = coalesce(c.c, 0)
    from ${posts} p2
      left join (select post_id, sum(stars)::int s, count(*)::int c from ${ratings} group by post_id) r on r.post_id = p2.id
      left join (select post_id, count(*)::int c from ${bookmarks} group by post_id) b on b.post_id = p2.id
      left join (select post_id, count(*)::int c from ${comments} where status = 'published' group by post_id) c on c.post_id = p2.id
    where p.id = p2.id`);
}

/**
 * สร้างข้อมูลทดสอบใหม่ทั้งชุด (ลบชุดเก่าก่อน จึงกดซ้ำได้)
 * @param imageFor คืน URL รูปผลลัพธ์ของโพสต์ (ถ้ามีไฟล์) หรือ null
 */
export async function seedDemo(imageFor: (id: string) => Promise<string | null>) {
  const db = await getDb();
  await clearDemo(db);
  const r = rng(20261021);
  const images = await Promise.all(DEMO_POSTS.map((p) => imageFor(p.id)));
  const stats = { users: 0, posts: 0, ratings: 0, bookmarks: 0, comments: 0, copies: 0, views: 0, follows: 0, images: images.filter(Boolean).length };

  await db.transaction(async (tx) => {
    const t = tx as unknown as DB;

    /* ---------- ผู้ใช้จำลอง ---------- */
    const creatorRows = await t
      .insert(users)
      .values(
        DEMO_CREATORS.map((c) => ({
          accountKey: `${DEMO_PROVIDER}:${c.handle}`,
          provider: DEMO_PROVIDER,
          name: c.name,
          handle: c.handle,
          bio: `${DEMO_BIO_NOTE} · ${c.bio}`,
          profession: c.profession,
          xp: c.xp,
          frame: c.frame ?? null,
          termsAcceptedAt: new Date(),
          termsVersion: TERMS_VERSION,
        })),
      )
      .returning({ id: users.id, handle: users.handle });
    const audienceRows = await t
      .insert(users)
      .values(
        DEMO_AUDIENCE.map((a, i) => {
          const handle = `demo_user${String(i + 1).padStart(2, "0")}`;
          return {
            accountKey: `${DEMO_PROVIDER}:${handle}`,
            provider: DEMO_PROVIDER,
            name: `${a.name} (ทดสอบ)`,
            handle,
            bio: DEMO_BIO_NOTE,
            profession: a.profession,
            xp: 10 + Math.floor(r() * 400),
            termsAcceptedAt: new Date(),
            termsVersion: TERMS_VERSION,
          };
        }),
      )
      .returning({ id: users.id });
    stats.users = creatorRows.length + audienceRows.length;
    const creatorId = new Map(DEMO_CREATORS.map((c, i) => [c.key, creatorRows[i].id]));
    const everyone = [...creatorRows.map((x) => x.id), ...audienceRows.map((x) => x.id)];

    /* ---------- โพสต์ Prompt สร้างภาพ ---------- */
    await t.insert(posts).values(
      DEMO_POSTS.map((p, i) => {
        const when = ago(1 + ((i * 7) % 13), r);
        return {
          id: p.id,
          authorId: creatorId.get(p.creator)!,
          type: "prompt" as const,
          title: p.title,
          body: p.body,
          category: p.category,
          aiTag: p.aiTag,
          professions: p.professions,
          imageUrl: images[i],
          status: "published" as const,
          moderation: { decision: "allow" as const, reasons: [], ai: null, checkedAt: when.toISOString() },
          createdAt: when,
          publishedAt: when,
        };
      }),
    );
    stats.posts = DEMO_POSTS.length;

    /* ---------- กิจกรรม: เทน้ำหนักไปที่ Prompt สร้างภาพ ---------- */
    const all = await t
      .select({ id: posts.id, category: posts.category, authorId: posts.authorId })
      .from(posts)
      .where(and(eq(posts.status, "published"), sql`${posts.type} <> 'extension'`));
    const demoIds = new Set(DEMO_POSTS.map((p) => p.id));
    const isImage = (p: { id: string; category: string }) => demoIds.has(p.id) || p.category === "รูปภาพ";

    const ratingRows: { userId: string; postId: string; stars: number; createdAt: Date }[] = [];
    const bookmarkRows: { userId: string; postId: string; createdAt: Date }[] = [];
    const commentRows: { postId: string; userId: string; body: string; status: "published"; createdAt: Date }[] = [];
    const ledger = new Map<string, { postId: string; day: string; copies: number; views: number; bookmarks: number; ratings: number }>();
    const add = (postId: string, daysAgo: number, k: "copies" | "views" | "bookmarks" | "ratings", n: number) => {
      const day = bkkDay(daysAgo);
      const key = `${postId}|${day}`;
      const row = ledger.get(key) ?? { postId, day, copies: 0, views: 0, bookmarks: 0, ratings: 0 };
      row[k] += n;
      ledger.set(key, row);
    };
    // กิจกรรมช่วงหลังมีมากกว่า (ให้คะแนนมาแรงสูง)
    const recentDay = () => Math.floor(Math.pow(r(), 1.8) * 14);

    for (const p of all) {
      const img = isImage(p);
      for (const uid of everyone) {
        if (uid === p.authorId) continue;
        if (r() < (img ? 0.6 : 0.12)) {
          const d = recentDay();
          ratingRows.push({ userId: uid, postId: p.id, stars: img ? (r() < 0.75 ? 5 : 4) : 3 + Math.floor(r() * 3), createdAt: ago(d, r) });
          add(p.id, d, "ratings", 1);
        }
        if (r() < (img ? 0.3 : 0.04)) {
          const d = recentDay();
          bookmarkRows.push({ userId: uid, postId: p.id, createdAt: ago(d, r) });
          add(p.id, d, "bookmarks", 1);
        }
      }
      // คอมเมนต์
      const nComments = img ? 2 + Math.floor(r() * 3) : r() < 0.25 ? 1 : 0;
      const pool = img ? DEMO_COMMENTS.image : DEMO_COMMENTS.general;
      for (let i = 0; i < nComments; i++) {
        const uid = everyone[Math.floor(r() * everyone.length)];
        if (uid === p.authorId) continue;
        commentRows.push({ postId: p.id, userId: uid, body: pool[Math.floor(r() * pool.length)], status: "published", createdAt: ago(recentDay(), r) });
      }
      // คัดลอก / เปิดดู
      const copies = img ? 25 + Math.floor(r() * 60) : Math.floor(r() * 6);
      const views = img ? 120 + Math.floor(r() * 300) : 10 + Math.floor(r() * 50);
      for (let i = 0; i < copies; i++) add(p.id, recentDay(), "copies", 1);
      for (let i = 0; i < views; i++) add(p.id, recentDay(), "views", 1);
      stats.copies += copies;
      stats.views += views;
    }

    for (const chunk of chunks(ratingRows, 500)) await t.insert(ratings).values(chunk).onConflictDoNothing();
    for (const chunk of chunks(bookmarkRows, 500)) await t.insert(bookmarks).values(chunk).onConflictDoNothing();
    const commentIds: string[] = [];
    for (const chunk of chunks(commentRows, 500)) commentIds.push(...(await t.insert(comments).values(chunk).returning({ id: comments.id })).map((x) => x.id));
    // ถูกใจคอมเมนต์ 0-6 คนต่อคอมเมนต์
    const likeRows: { commentId: string; userId: string }[] = [];
    for (const id of commentIds) {
      const n = Math.floor(r() * 7);
      const who = new Set<string>();
      while (who.size < n) who.add(everyone[Math.floor(r() * everyone.length)]);
      for (const userId of who) likeRows.push({ commentId: id, userId });
    }
    for (const chunk of chunks(likeRows, 500)) await t.insert(commentLikes).values(chunk).onConflictDoNothing();
    stats.ratings = ratingRows.length;
    stats.bookmarks = bookmarkRows.length;
    stats.comments = commentRows.length;

    // ติดตามเจ้าของโพสต์จำลอง
    const followRows: { followerId: string; followingId: string }[] = [];
    for (const a of audienceRows) for (const c of creatorRows) if (r() < 0.45) followRows.push({ followerId: a.id, followingId: c.id });
    if (followRows.length) await t.insert(follows).values(followRows).onConflictDoNothing();
    stats.follows = followRows.length;

    /* ---------- บันทึกยอดที่เพิ่ม (ไว้หักคืน) + อัปเดตตัวเลขของโพสต์ ---------- */
    const led = [...ledger.values()];
    for (const chunk of chunks(led, 500)) {
      await t.insert(demoLedger).values(chunk);
      await t
        .insert(postDailyStats)
        .values(chunk)
        .onConflictDoUpdate({
          target: [postDailyStats.postId, postDailyStats.day],
          set: {
            copies: sql`${postDailyStats.copies} + excluded.copies`,
            views: sql`${postDailyStats.views} + excluded.views`,
            bookmarks: sql`${postDailyStats.bookmarks} + excluded.bookmarks`,
            ratings: sql`${postDailyStats.ratings} + excluded.ratings`,
          },
        });
    }
    await t.execute(sql`
      update ${posts} p set copy_count = p.copy_count + l.copies, view_count = p.view_count + l.views
      from (select post_id, sum(copies)::int copies, sum(views)::int views from ${demoLedger} group by post_id) l
      where l.post_id = p.id`);
    await recount(t);
  });

  invalidatePosts();
  return stats;
}

function chunks<T>(arr: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

