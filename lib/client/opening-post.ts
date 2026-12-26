/**
 * จำโพสต์ที่เพิ่งกดเปิดจากการ์ด (ในหน่วยความจำของแท็บนี้เท่านั้น) เพื่อให้หน้าโพสต์
 * - แสดงชื่อและรูปได้ทันทีระหว่างรอข้อมูลที่เหลือ
 * - ต่อภาพเคลื่อนไหวจากการ์ดใบที่กด (ชื่อใน <PostMorph> ต้องตรงกันทั้งสองหน้า)
 * - ปุ่มกลับพาไปตำแหน่งเดิมในรายการ
 */
import type { PostView } from "@/lib/data";

export type OpenedFrom = "post" | "hero";
export type OpeningPost = Pick<PostView, "id" | "title" | "image" | "cat">;

let opening: { post: OpeningPost; from: OpenedFrom } | null = null;

export function setOpening(post: OpeningPost, from: OpenedFrom = "post") {
  opening = { post: { id: post.id, title: post.title, image: post.image, cat: post.cat }, from };
}
export const clearOpening = () => {
  opening = null;
};
export const openingFor = (id: string) => (opening?.post.id === id ? opening : null);
