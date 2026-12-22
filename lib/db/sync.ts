/**
 * ซิงก์เนื้อหาทางการ (ผู้ใช้ระบบ "ทีม ThaiPrompt", โพสต์ตั้งต้น, รางวัล) — idempotent เรียกซ้ำได้
 * ถูกเรียกหลัง migrate ทุกครั้งตอน build เพื่อให้รูปที่เพิ่มใน public/images/posts ผูกกับโพสต์อัตโนมัติ
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import type { DB } from "./index";
import { posts, rewards, users } from "./schema";
import { RETIRED_POST_IDS, SEED_POSTS, SEED_REWARDS } from "../../scripts/seed-data";
import { DEMO_POSTS } from "../demo/data";

export const SYSTEM_KEY = "system:thaiprompt";

export function findPostImage(id: string, root = process.cwd()) {
  for (const ext of ["webp", "png", "jpg", "jpeg"]) {
    if (existsSync(join(root, "public", "images", "posts", `${id}.${ext}`))) return `/images/posts/${id}.${ext}`;
  }
  return null;
}

export async function syncOfficialContent(db: DB, opts: { log?: (s: string) => void } = {}) {
  const log = opts.log ?? (() => {});
  const [sys] = await db
    .insert(users)
    .values({
      accountKey: SYSTEM_KEY,
      provider: "system",
      name: "ทีม ThaiPrompt",
      handle: "thaiprompt",
      bio: "บัญชีทางการ รวม Prompt คัดสรรและเทคนิคประจำสัปดาห์",
      termsAcceptedAt: new Date(),
      termsVersion: "system",
    })
    .onConflictDoUpdate({ target: users.accountKey, set: { name: "ทีม ThaiPrompt" } })
    .returning({ id: users.id });

  let created = 0;
  let imaged = 0;
  for (const p of SEED_POSTS) {
    const image = findPostImage(p.id);
    if (image) imaged++;
    const values = {
      id: p.id,
      authorId: sys.id,
      type: p.type,
      title: p.title,
      body: p.body,
      category: p.category,
      aiTag: p.aiTag,
      professions: p.professions,
      imageUrl: image,
      link: p.link ?? null,
      pros: p.pros ?? null,
      cons: p.cons ?? null,
      steps: p.steps ?? null,
      difficulty: p.difficulty ?? null,
      status: "published" as const,
      publishedAt: new Date(),
      moderation: { decision: "allow" as const, reasons: [], ai: null, checkedAt: new Date().toISOString() },
    };
    const r = await db
      .insert(posts)
      .values(values)
      .onConflictDoUpdate({
        target: posts.id,
        // อัปเดตเนื้อหา/รูปของโพสต์ทางการ แต่ไม่แตะตัวนับและสถานะ (ผู้ดูแลอาจซ่อนไว้)
        set: {
          title: values.title,
          body: values.body,
          category: values.category,
          aiTag: values.aiTag,
          professions: values.professions,
          link: values.link,
          pros: values.pros,
          cons: values.cons,
          steps: values.steps,
          difficulty: values.difficulty,
          imageUrl: sql`coalesce(${image}, ${posts.imageUrl})`,
          updatedAt: new Date(),
        },
        // อัปเดตเฉพาะเมื่อเนื้อหาเปลี่ยนจริง ไม่เช่นนั้นวันที่ "อัปเดตล่าสุด" บนการ์ดจะเปลี่ยนทุกครั้งที่ deploy
        setWhere: sql`(${posts.title}, ${posts.body}, ${posts.category}, ${posts.aiTag}, ${posts.professions}, ${posts.link}, ${posts.pros}, ${posts.cons}, ${posts.steps}, ${posts.difficulty}, ${posts.imageUrl})
          is distinct from (excluded.title, excluded.body, excluded.category, excluded.ai_tag, excluded.professions, excluded.link, excluded.pros, excluded.cons, excluded.steps, excluded.difficulty, coalesce(excluded.image_url, ${posts.imageUrl}))`,
      })
      .returning({ inserted: sql<boolean>`(xmax = 0)` });
    if (r[0]?.inserted) created++;
  }

  // จำกัดเฉพาะโพสต์ของบัญชีทางการ จะไม่แตะโพสต์ของผู้ใช้
  const retired = await db
    .update(posts)
    .set({ status: "removed" })
    .where(and(inArray(posts.id, RETIRED_POST_IDS), eq(posts.authorId, sys.id), ne(posts.status, "removed")))
    .returning({ id: posts.id });
  if (retired.length) log(`retired official posts: ${retired.map((r) => r.id).join(", ")}`);

  for (const rw of SEED_REWARDS) {
    await db
      .insert(rewards)
      .values({ ...rw, stock: "stock" in rw ? rw.stock : null })
      .onConflictDoUpdate({ target: rewards.id, set: { title: rw.title, description: rw.description, minLevel: rw.minLevel, sort: rw.sort } });
  }
  // โพสต์ข้อมูลทดสอบ (สร้างจากหน้า /admin) — ผูกรูปที่เพิ่งเพิ่มใน public/images/posts ให้ทันทีที่ deploy
  let demoImaged = 0;
  for (const p of DEMO_POSTS) {
    const image = findPostImage(p.id);
    if (!image) continue;
    const r = await db.update(posts).set({ imageUrl: image }).where(sql`${posts.id} = ${p.id} and ${posts.imageUrl} is distinct from ${image}`).returning({ id: posts.id });
    demoImaged += r.length;
  }
  if (demoImaged) log(`demo posts: bound ${demoImaged} new image(s)`);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(posts).where(eq(posts.authorId, sys.id));
  log(`official posts: ${n} (new ${created}, with image ${imaged}/${SEED_POSTS.length}) · rewards: ${SEED_REWARDS.length}`);
}
