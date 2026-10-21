import "server-only";
import { unstable_cache } from "next/cache";
import type { PostView } from "@/lib/data";
import type { User } from "@/lib/db/schema";
import type { ListQuery } from "@/lib/validation";
import { POSTS_TAG } from "./cache-tags";
import { listPosts, personalize } from "./posts";

/**
 * แคชรายการโพสต์สาธารณะ (หน้าแรก ค้นหา ตัวกรอง โปรไฟล์คนอื่น) ร่วมกันทุกผู้ใช้ 30 วินาที
 * - ผู้ใช้ 100 คนเปิดหน้าแรกพร้อมกัน → query ฐานข้อมูลแค่ครั้งเดียว
 * - ข้อมูลเฉพาะตัว (บันทึกไว้/ดาวของฉัน) ยังดึงสดทุกครั้งด้วย query เล็ก ๆ ผ่าน personalize()
 * - โพสต์ใหม่/แก้ไข/ลบ/อนุมัติ จะล้างแคชทันที (invalidatePosts)
 */

const publicList = unstable_cache(async (key: string) => listPosts(JSON.parse(key) as ListQuery, null), ["feed-v2"], {
  revalidate: 30,
  tags: [POSTS_TAG],
});

type Viewer = (Pick<User, "id" | "handle"> & { isAdmin?: boolean }) | null;

export async function listPostsCached(q: ListQuery, viewer: Viewer): Promise<{ items: PostView[]; nextCursor: number | null }> {
  // รายการที่ขึ้นกับผู้ชม (บันทึกไว้ / โปรไฟล์ตัวเองที่เห็นโพสต์รอตรวจ / ผู้ดูแล) ไม่ใช้แคชร่วม
  const personal = q.saved || viewer?.isAdmin || (!!q.author && !!viewer && q.author.toLowerCase() === viewer.handle);
  if (personal) {
    const { items, nextCursor } = await listPosts(q, viewer);
    return { items, nextCursor };
  }
  const key = JSON.stringify(Object.fromEntries(Object.entries(q).sort(([a], [b]) => a.localeCompare(b))));
  const { items, nextCursor, authorIds = [] } = await publicList(key);
  return { items: viewer ? await personalize(items, authorIds, viewer) : items, nextCursor };
}

