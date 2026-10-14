import { GUIDE } from "./data";

/** แนะนำแท็กจากคำค้นหา — ผู้ใช้กด Tab เพื่อรับ (Recognition rather than recall) */
export function suggestFor(text: string, activeTags: string[]): string[] {
  const t = text.trim().toLowerCase();
  if (!t) return [];
  const hit = GUIDE.find((g) => g.kw.some((k) => t.includes(k.toLowerCase())));
  if (!hit) return [];
  return hit.tags.filter((tag) => !activeTags.includes(tag));
}
