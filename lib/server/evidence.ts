import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { TestEvidence, TestedWith } from "@/lib/data";

/**
 * หลักฐานการทดสอบ Prompt กับ AI จริง
 * อ่านจาก scripts/ai-results/<id>.json ซึ่งได้จากคำสั่ง `npm run ai:results -- run` (หรือคัดลอกจากหน้าเว็บของ AI ด้วยมือ)
 * เพิ่มผลทดสอบใหม่แล้ว deploy — ป้าย "ทดสอบกับ ..." จะขึ้นให้เอง โพสต์ที่ยังไม่มีผลทดสอบจะไม่มีป้ายนี้
 */
const DIR = join(process.cwd(), "scripts", "ai-results");

type Raw = { id: string; model?: string; prompt?: string; answer?: string; createdAt?: string };
let all: Map<string, Raw> | null = null;

function load() {
  if (all) return all;
  all = new Map();
  if (!existsSync(DIR)) return all;
  for (const f of readdirSync(DIR)) {
    if (!f.endsWith(".json")) continue;
    try {
      const r = JSON.parse(readFileSync(join(DIR, f), "utf8")) as Raw;
      if (r.id && r.model && r.prompt && r.answer && r.createdAt) all.set(r.id, r);
    } catch {
      // ไฟล์เสียไฟล์เดียวไม่ควรทำให้ทั้งเว็บล่ม
    }
  }
  return all;
}

/**
 * ผลทดสอบใช้ได้เฉพาะเมื่อเนื้อหาโพสต์ยังเป็นฉบับเดียวกับที่ทดสอบ
 * (ข้อความทุกส่วนนอกช่อง [ ] ต้องพบในข้อความที่ส่งให้ AI ตามลำดับเดิม) — แก้ Prompt แล้วป้ายจะหายไปจนกว่าจะทดสอบใหม่
 */
export function sameVersion(body: string, sentPrompt: string) {
  let at = 0;
  const flat = (s: string) => s.replace(/\s+/g, " ").trim();
  const sent = flat(sentPrompt);
  for (const part of body.split(/\[[^\]\n]*\]/).map(flat).filter(Boolean)) {
    const i = sent.indexOf(part, at);
    if (i < 0) return false;
    at = i + part.length;
  }
  return true;
}

/** โพสต์ทางการที่คำตอบเป็นข้อความ (รูปประกอบคือภาพคำตอบ ไม่ใช่ภาพที่ AI สร้าง) */
export const textResultIds = () => [...load().keys()];

export function testedWith(id: string, body: string): TestedWith | null {
  const r = load().get(id);
  return r && sameVersion(body, r.prompt!) ? { model: r.model!, at: r.createdAt! } : null;
}

export function evidenceFor(id: string, body: string): TestEvidence | null {
  const t = testedWith(id, body);
  if (!t) return null;
  const r = load().get(id)!;
  return { ...t, prompt: r.prompt!, answer: r.answer! };
}
