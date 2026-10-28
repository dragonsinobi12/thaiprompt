/**
 * ตัวตรวจแบบกฎ (rule-based) — ทำงานทันทีโดยไม่ต้องเรียก API ภายนอก
 * ใช้ Knowledge Base ใน kb.ts + ตัวตรวจข้อมูลส่วนบุคคล (PII) ตามรูปแบบข้อมูลของไทย
 */
import type { ModerationReason } from "@/lib/db/schema";
import { PII_POLICY, POLICIES, TRUSTED_LINK_HOSTS } from "./kb";

const ZERO_WIDTH = /[​-‍⁠﻿]/g;

export function normalize(text: string) {
  return text.normalize("NFC").replace(ZERO_WIDTH, "").toLowerCase();
}
/** ตัดช่องว่างและสัญลักษณ์ทิ้ง กันการเลี่ยงคำด้วย "บ า ค า ร่ า" หรือ "ส.ล็.อ.ต" */
export function squash(text: string) {
  return normalize(text).replace(/[\s._\-*|/\\,'"`~^]+/g, "");
}

function excerptAround(text: string, idx: number, len: number) {
  const s = Math.max(0, idx - 15);
  const e = Math.min(text.length, idx + len + 15);
  return (s > 0 ? "…" : "") + text.slice(s, e).replace(/\s+/g, " ") + (e < text.length ? "…" : "");
}

/* ---------- PII ---------- */

/** ตรวจเลขบัตรประชาชนไทย 13 หลักด้วย checksum (ลดการจับตัวเลขทั่วไปผิด) */
export function isThaiNationalId(digits: string) {
  if (!/^\d{13}$/.test(digits)) return false;
  if (/^(\d)\1{12}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(digits[i]) * (13 - i);
  return (11 - (sum % 11)) % 10 === Number(digits[12]);
}

export function luhn(digits: string) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function findPII(text: string): { kind: string; excerpt: string }[] {
  const found: { kind: string; excerpt: string }[] = [];
  const mask = (s: string) => (s.length <= 4 ? "****" : s.slice(0, 2) + "*".repeat(Math.max(2, s.length - 4)) + s.slice(-2));

  for (const m of text.matchAll(/\b\d[\d\s-]{11,20}\d\b/g)) {
    const d = m[0].replace(/\D/g, "");
    if (d.length === 13 && isThaiNationalId(d)) found.push({ kind: "เลขบัตรประชาชน", excerpt: mask(d) });
    else if (d.length >= 13 && d.length <= 19 && luhn(d) && /^[3-6]/.test(d)) found.push({ kind: "เลขบัตรเครดิต", excerpt: mask(d) });
  }
  for (const m of text.matchAll(/(?:\+66|\b0)[689]\d(?:[\s-]?\d){7}\b/g)) {
    found.push({ kind: "เบอร์โทรศัพท์", excerpt: mask(m[0].replace(/\D/g, "")) });
  }
  for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
    if (/@(example|test|email|domain)\.(com|org)$/i.test(m[0])) continue;
    found.push({ kind: "อีเมล", excerpt: m[0].replace(/^(.{2}).*(@.*)$/, "$1***$2") });
  }
  for (const m of text.matchAll(/\b\d{3}-\d-\d{5}-\d\b/g)) {
    found.push({ kind: "เลขบัญชีธนาคาร", excerpt: mask(m[0].replace(/\D/g, "")) });
  }
  return found;
}

/* ---------- Links ---------- */

export function checkLink(link: string | null | undefined): ModerationReason | null {
  if (!link) return null;
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return { source: "rule", code: "link_invalid", label: "ลิงก์ไม่ถูกต้อง", severity: "block" };
  }
  if (u.protocol !== "https:") {
    return { source: "rule", code: "link_insecure", label: "ลิงก์ต้องขึ้นต้นด้วย https://", severity: "block" };
  }
  const host = u.hostname.toLowerCase();
  const trusted = TRUSTED_LINK_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  if (!trusted) {
    return {
      source: "rule",
      code: "link_untrusted",
      label: "ลิงก์ไม่ได้อยู่ในรายชื่อแหล่งดาวน์โหลดทางการ — รอผู้ดูแลตรวจสอบ",
      severity: "review",
      excerpt: host,
    };
  }
  return null;
}

/* ---------- ข้อความผิดปกติ (ไม่สื่อความหมาย / สแปมตัวอักษร) ---------- */

/** แถวแป้นพิมพ์ ใช้จับการกดมั่ว เช่น "ฟหกดเาสวง" หรือ "asdfghjkl" */
const KEY_ROWS = ["ๅ/-ภถุึคตจขช", "ๆไำพะัีรนยบล", "ฟหกดเ้่าสวง", "ผปแอิืทมใฝ", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
const MASH_LEN = 7;
const MASH = new Set(KEY_ROWS.flatMap((row) => Array.from({ length: Math.max(0, row.length - MASH_LEN + 1) }, (_, i) => row.slice(i, i + MASH_LEN))));

/**
 * ตรวจข้อความที่ไม่สื่อความหมาย คืนรายการเหตุผล (ว่าง = ปกติ)
 * - ตัวอักษรเดียวกันซ้ำติดกัน ≥ 10 ตัว (ยกเว้นตัวเลข เช่น 555 และเส้นคั่น ---- ====)
 * - กดแป้นพิมพ์มั่วตามแถว ≥ 7 ตัว
 * - พยัญชนะอังกฤษติดกัน ≥ 8 ตัวโดยไม่มีสระ
 * - สัญลักษณ์/อีโมจิมากกว่าตัวอักษร
 * - คำเดียวกันซ้ำเกินครึ่งของข้อความ
 */
export function findGibberish(text: string): string[] {
  const out: string[] = [];
  const t = normalize(text);
  if (/([^\s\d\-=_*#~.·•])\1{9,}/u.test(t)) out.push("ตัวอักษรซ้ำติดกันจำนวนมาก");
  const flat = t.replace(/\s+/g, "");
  for (let i = 0; i + MASH_LEN <= flat.length; i++) {
    if (MASH.has(flat.slice(i, i + MASH_LEN))) {
      out.push("พิมพ์แป้นมั่ว");
      break;
    }
  }
  if (/(^|[^a-z])[b-df-hj-np-tv-z]{8,}($|[^a-z])/.test(t.replace(/https?:\/\/\S+/g, " "))) out.push("ตัวอักษรอังกฤษไม่เป็นคำ");
  // ไม่นับเส้นคั่นแบบ markdown (---- ==== ****) เป็นสัญลักษณ์
  const nonSpace = [...flat.replace(/[-=_*#~.·•]{3,}/g, "")];
  if (nonSpace.length >= 20) {
    const letters = nonSpace.filter((c) => /[\p{L}\p{M}\p{N}]/u.test(c)).length;
    if (letters / nonSpace.length < 0.4) out.push("สัญลักษณ์หรืออีโมจิมากเกินไป");
  }
  const words = t.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length >= 8) {
    const freq = new Map<string, number>();
    for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
    if (Math.max(...freq.values()) / words.length > 0.5) out.push("คำเดียวกันซ้ำหลายครั้ง");
  }
  return out;
}

export const GIBBERISH_POLICY = {
  code: "gibberish",
  title: "ข้อความผิดปกติ / ไม่สื่อความหมาย",
  severity: "review" as const,
  law: "แนวทางชุมชน ThaiPrompt (คุณภาพเนื้อหา)",
};

/* ---------- Policies ---------- */

export function checkRules(text: string): ModerationReason[] {
  const plain = normalize(text);
  const flat = squash(text);
  const reasons: ModerationReason[] = [];

  for (const p of POLICIES) {
    let hitIdx = -1;
    let hitLen = 0;
    for (const re of p.patterns) {
      const m = re.exec(plain);
      if (m) {
        hitIdx = m.index;
        hitLen = m[0].length;
        break;
      }
      if (re.test(flat)) {
        hitIdx = 0;
        hitLen = 0;
        break;
      }
    }
    if (hitIdx < 0) continue;
    if (p.requireAny && !p.requireAny.some((r) => r.test(plain) || r.test(flat))) continue;
    let severity = p.severity;
    if (severity === "block" && p.softenIf?.some((r) => r.test(plain))) severity = "review";
    reasons.push({
      source: "rule",
      code: p.code,
      label: p.title,
      severity,
      law: p.law,
      excerpt: hitLen ? excerptAround(text, hitIdx, hitLen) : undefined,
    });
  }

  const junk = findGibberish(text);
  if (junk.length) {
    reasons.push({
      source: "rule",
      code: GIBBERISH_POLICY.code,
      label: `${GIBBERISH_POLICY.title}: ${junk.join(", ")}`,
      severity: GIBBERISH_POLICY.severity,
      law: GIBBERISH_POLICY.law,
    });
  }

  const pii = findPII(text);
  if (pii.length) {
    reasons.push({
      source: "rule",
      code: PII_POLICY.code,
      label: `${PII_POLICY.title}: ${[...new Set(pii.map((x) => x.kind))].join(", ")}`,
      severity: PII_POLICY.severity,
      law: PII_POLICY.law,
      excerpt: pii.map((x) => x.excerpt).slice(0, 3).join(", "),
    });
  }
  return reasons;
}
