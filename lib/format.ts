export function oneLineSnippet(body: string, max = 64) {
  let s = body.replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  s = s.split(/[.!?。]\s|\n/)[0];
  if (s.length > max) s = s.slice(0, max).trim() + "…";
  else if (s.length < body.trim().length) s += "…";
  return `“${s}”`;
}
export const diffLabel = (d?: number) => (d === 1 ? "ง่าย" : d === 2 ? "ปานกลาง" : "ยาก");

const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
/** วันที่แบบไทย (พ.ศ. เวลาไทยเสมอ) — คำนวณเองเพื่อให้เซิร์ฟเวอร์กับเบราว์เซอร์ได้ข้อความเดียวกัน */
export function thaiDate(iso: string) {
  const d = new Date(new Date(iso).getTime() + 7 * 3600_000);
  return `${d.getUTCDate()} ${TH_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear() + 543}`;
}

/** Prompt มีช่องให้เติมข้อมูล เช่น [วางเนื้อหา] หรือไม่ */
export const hasPlaceholder = (body: string) => /\[[^\]\n]{1,80}\]/.test(body);
