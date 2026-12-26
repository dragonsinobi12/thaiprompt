import "server-only";
import { unstable_cache } from "next/cache";
import type { PostView } from "@/lib/data";
import type { User } from "@/lib/db/schema";
import type { ListQuery } from "@/lib/validation";
import { isTextResult } from "@/lib/post-image";
import { POSTS_TAG } from "./cache-tags";
import { listPosts, personalize } from "./posts";

/**
 * แคชรายการโพสต์สาธารณะ (หน้าแรก ค้นหา ตัวกรอง โปรไฟล์คนอื่น) ร่วมกันทุกผู้ใช้ 30 วินาที
 * - ผู้ใช้ 100 คนเปิดหน้าแรกพร้อมกัน → query ฐานข้อมูลแค่ครั้งเดียว
 * - ข้อมูลเฉพาะตัว (บันทึกไว้/ดาวของฉัน) ยังดึงสดทุกครั้งด้วย query เล็ก ๆ ผ่าน personalize()
 * - โพสต์ใหม่/แก้ไข/ลบ/อนุมัติ จะล้างแคชทันที (invalidatePosts)
 */

const publicList = unstable_cache(async (key: string) => listPosts(JSON.parse(key) as ListQuery, null), ["feed-v5"], {
  revalidate: 30,
  tags: [POSTS_TAG],
});

/** จำนวนการ์ดชุดแรกของหน้าแรก — ส่งมากับ HTML จึงเห็น Prompt ทันทีโดยไม่ต้องรอ JavaScript */
export const HOME_LIMIT = 12;

/** ฟีดหน้าแรกสำหรับเรนเดอร์ฝั่งเซิร์ฟเวอร์ — ถ้าฐานข้อมูลไม่พร้อม (เช่น ตอน build) คืน null แล้วให้หน้าเว็บโหลดเอง */
export async function homeFeed() {
  try {
    const q: ListQuery = { tab: "all", sort: "popular", cursor: 0, limit: HOME_LIMIT };
    return await listPostsCached(q, null);
  } catch (e) {
    console.error("[home] โหลดฟีดฝั่งเซิร์ฟเวอร์ไม่สำเร็จ", e instanceof Error ? e.message : e);
    return null;
  }
}

/** โพสต์ภาพบนส่วนหัวหน้าแรก เห็นทีละสามใบ ที่เหลือรอให้หยิบหรือกดดูต่อ (ไม่ใช้โพสต์จากบัญชีจำลอง) — ส่งเฉพาะข้อมูลที่การ์ดใช้ */
const heroList = unstable_cache(
  async () => {
    const q: ListQuery = { tab: "prompt", cat: "รูปภาพ", sort: "popular", cursor: 0, limit: 24 };
    const { items } = await listPosts(q, null, { visualFirst: true });
    return items.filter((p) => p.image && !p.author.demo && !isTextResult(p.image)).slice(0, 6).map(({ id, title, image, cat }) => ({ id, title, image, cat }));
  },
  ["home-hero-v2"],
  { revalidate: 300, tags: [POSTS_TAG] },
);
export const heroPosts = () => heroList().catch(() => []);

type Viewer = (Pick<User, "id" | "handle"> & { isAdmin?: boolean }) | null;

export async function listPostsCached(q: ListQuery, viewer: Viewer): Promise<{ items: PostView[]; nextCursor: number | null; approx?: boolean }> {
  // รายการที่ขึ้นกับผู้ชม (บันทึกไว้ / โปรไฟล์ตัวเองที่เห็นโพสต์รอตรวจ / ผู้ดูแล) ไม่ใช้แคชร่วม
  const personal = q.saved || viewer?.isAdmin || (!!q.author && !!viewer && q.author.toLowerCase() === viewer.handle);
  if (personal) {
    const { items, nextCursor, approx } = await listPosts(q, viewer);
    return { items, nextCursor, approx };
  }
  const key = JSON.stringify(Object.fromEntries(Object.entries(q).sort(([a], [b]) => a.localeCompare(b))));
  const { items, nextCursor, authorIds = [], approx } = await publicList(key);
  return { items: viewer ? await personalize(items, authorIds, viewer) : items, nextCursor, approx };
}

