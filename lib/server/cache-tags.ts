import "server-only";
import { revalidateTag } from "next/cache";

/** แท็กแคชของรายการโพสต์ (ฟีดหน้าแรก, ค้นหา, หน้า Trending) */
export const POSTS_TAG = "posts";

/** เรียกหลังโพสต์ถูกสร้าง/แก้ไข/ลบ/อนุมัติ/ปฏิเสธ — ล้างแคชรายการโพสต์และหน้า Trending ทันที */
export function invalidatePosts() {
  try {
    revalidateTag(POSTS_TAG, { expire: 0 });
  } catch {
    // นอก request ของ Next (เช่น unit test / สคริปต์) ไม่มีแคชให้ล้าง
  }
}
