/**
 * สวิตช์เปิด/ปิดฟีเจอร์ (โค้ดยังอยู่ครบ เปิดกลับได้ทันที)
 * - เปิดชั่วคราวผ่าน env ได้: NEXT_PUBLIC_FEATURE_COMMENT_LIKES=true (ต้อง redeploy)
 */
export const FEATURES = {
  /** ถูกใจคอมเมนต์ — ปิดไว้ก่อน (ตาราง comment_likes, API /api/comments/[id]/like และปุ่มในหน้าโพสต์ยังเก็บไว้) */
  commentLikes: process.env.NEXT_PUBLIC_FEATURE_COMMENT_LIKES === "true",
};
