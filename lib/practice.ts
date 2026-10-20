/** ตรวจองค์ประกอบ Prompt ในโหมดฝึกซ้อม — ใช้ทั้งหน้าเว็บ (แสดงผลทันที) และเซิร์ฟเวอร์ (บันทึกคะแนนจริง) */
import type { RubricItem } from "./data";

export type RubricResult = (RubricItem & { pass: boolean })[];

export const evaluateRubric = (text: string, rubric: RubricItem[]): RubricResult => {
  const t = text.toLowerCase();
  return rubric.map((r) => ({ ...r, pass: r.kws.some((k) => t.includes(k.toLowerCase())) }));
};

/** ใช้ rubric เดียวกันเป็นตัวช่วยตอนสร้างโพสต์: บอกว่า Prompt ครบองค์ประกอบหรือยัง */
export const GENERIC_RUBRIC: RubricItem[] = [
  { key: "role", label: "บทบาท", hint: "เริ่มด้วย \"คุณคือ...\" เพื่อบอกว่า AI ควรคิดแบบใคร", kws: ["คุณคือ", "คุณเป็น", "ในฐานะ", "ทำหน้าที่", "สวมบทบาท", "you are", "act as"] },
  { key: "context", label: "บริบท", hint: "บอกข้อมูลที่ AI ไม่รู้ เช่น กลุ่มเป้าหมาย สถานการณ์ หรือเว้นช่อง [ ] ให้ผู้ใช้เติม", kws: ["[", "กลุ่ม", "สำหรับ", "เนื้อหา", "ข้อมูล", "หัวข้อ", "ระดับ", "context"] },
  { key: "format", label: "รูปแบบผลลัพธ์", hint: "กำหนดความยาว จำนวนข้อ ตาราง หรือโครงสร้างคำตอบ", kws: ["บรรทัด", "ข้อ", "ตาราง", "ย่อหน้า", "รูปแบบ", "ไม่เกิน", "หัวข้อ", "--ar", "format", "table"] },
  { key: "constraint", label: "ข้อจำกัด", hint: "บอกสิ่งที่ห้ามทำ เช่น \"ห้ามเดาข้อมูล\" เพื่อลดคำตอบมั่ว", kws: ["ห้าม", "อย่า", "ไม่ต้อง", "เท่านั้น", "โดยไม่", "ถ้าไม่", "หากไม่", "--no", "do not", "don't", "no text"] },
];
