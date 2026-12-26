/**
 * รูปผลลัพธ์ที่มากับเว็บ (public/images/posts) มีรูปย่อสำหรับการ์ดเตรียมไว้แล้ว — สร้างด้วย scripts/card-images.ts
 * รูปที่ผู้ใช้อัปโหลดเองถูกย่อตั้งแต่ตอนอัปโหลด จึงใช้ไฟล์เดิม
 */
const OWN = /^\/images\/posts\/([\w-]+)\.(png|webp|jpe?g)$/;

export const cardImage = (src: string) => src.replace(OWN, "/images/posts/card/$1.webp");

/** รูปที่เว้นแถบว่างไว้ใส่ข้อความทางซ้าย — ถ้าครอปกลางรูปจะเหลือแถบสีจางติดขอบ จึงต้องเลื่อนกรอบไปทางขวา */
export const hasTextSpace = (src: string) => OWN.exec(src)?.[1] === "p14";

/** รูปผลลัพธ์แบบข้อความ (แผ่นคำตอบอยู่ชิดซ้ายของรูปย่อ) */
export const isTextResult = (src: string) => OWN.exec(src)?.[2] === "png";
