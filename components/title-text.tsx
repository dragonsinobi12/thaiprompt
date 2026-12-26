import { WHOLE_WORD_RE } from "@/lib/thai-words";

/** ชื่อที่ไม่ถูกตัดกลางคำเมื่อขึ้นบรรทัดใหม่ เช่น มินิมอล (ข้อความจริงไม่เปลี่ยน คัดลอกและค้นในหน้าได้ตามเดิม) */
export function TitleText({ children }: { children: string }) {
  return children.split(WHOLE_WORD_RE).map((s, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{s}</span> : s));
}
