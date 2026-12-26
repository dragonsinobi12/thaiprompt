import { GUIDE } from "./data";
import { WHOLE_WORD_RE, SPELLINGS, siteSpelling } from "./thai-words";

/** แนะนำแท็กจากคำค้นหา — ผู้ใช้กด Tab เพื่อรับ (Recognition rather than recall) */
export function suggestFor(text: string, activeTags: string[]): string[] {
  const t = siteSpelling(text.trim().toLowerCase());
  if (!t) return [];
  const hit = GUIDE.find((g) => g.kw.some((k) => t.includes(k.toLowerCase())));
  if (!hit) return [];
  return hit.tags.filter((tag) => !activeTags.includes(tag));
}

/** คำที่มีอยู่ในแทบทุกโพสต์ จึงไม่ช่วยคัดผลการค้นหา (ยังค้นเดี่ยว ๆ ได้ เพราะเทียบทั้งวลีเสมอ) */
const COMMON = new Set(
  "ให้ ที่ และ หรือ ของ ใน เป็น การ ความ ใช้ สำหรับ กับ จาก แบบ ช่วย อยาก ขอ ทำ วิธี ว่า ได้ ไป มา แล้ว จะ คือ มี ไม่ อะไร ยังไง เขียน สร้าง prompt พรอมต์ พรอมท์ พร้อมต์ ai the an to of for in with and or".split(" "),
);
const MAX_WORDS = 5;

/** รูปสะกดทั้งหมดที่ควรค้นของคำหนึ่ง (แบบที่เว็บใช้มาก่อน) */
const forms = (s: string) => {
  const typed = SPELLINGS.reduce((t, [site, alt]) => (alt.includes(site) ? t : t.replaceAll(site, alt)), s);
  return typed === s ? [s] : [s, typed];
};

/**
 * แยกคำค้นเป็น "ทั้งวลี" กับ "ทีละคำ" เพราะภาษาไทยเขียนติดกัน คนพิมพ์ เขียนอีเมลลูกค้า ควรเจอโพสต์ที่เขียนว่า อีเมลถึงลูกค้า
 * แต่ละช่องคือรูปสะกดที่ใช้แทนกันได้
 */
export function searchPlan(q: string): { phrase: string[]; words: string[][] } {
  const text = siteSpelling(q.trim().toLowerCase().replace(/\s+/g, " "));
  const seg = new Intl.Segmenter("th", { granularity: "word" });
  const words = text
    .split(WHOLE_WORD_RE)
    .flatMap((part, i) => (i % 2 ? [part] : [...seg.segment(part)].filter((s) => s.isWordLike).map((s) => s.segment)))
    .filter((w) => w.length > 1 && !COMMON.has(w));
  return { phrase: forms(text), words: [...new Set(words)].slice(0, MAX_WORDS).map(forms) };
}
