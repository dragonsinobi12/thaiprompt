/**
 * ตัวตรวจแบบกฎ (rule-based) — ทำงานทันทีโดยไม่ต้องเรียก API ภายนอก
 * ใช้ Knowledge Base ใน kb.ts + ตัวตรวจข้อมูลส่วนบุคคล (PII) ตามรูปแบบข้อมูลของไทย
 */
import type { ModerationReason } from "@/lib/db/schema";
import { PII_POLICY, POLICIES, TRUSTED_GITHUB_OWNERS, TRUSTED_LINK_HOSTS } from "./kb";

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

const THAI_DIGITS = /[๐-๙]/g;
/** แปลงเลขไทย ๐-๙ เป็นเลขอารบิก เพื่อให้ตรวจรูปแบบตัวเลขได้ */
export function arabicDigits(text: string) {
  return text.replace(THAI_DIGITS, (d) => String(d.charCodeAt(0) - 0x0e50));
}

/** มีคำบอกบริบทอยู่ก่อนหน้าตำแหน่ง idx ภายในระยะ win ตัวอักษรหรือไม่ */
const near = (text: string, idx: number, re: RegExp, win = 40) => re.test(text.slice(Math.max(0, idx - win), idx));

const ID_CTX = /(บัตร(ประจำตัว)?ประชาชน|เลขบัตร|ปชช|เลขประจำตัว|national id|citizen id|id card)/i;
const CARD_CTX = /(บัตรเครดิต|บัตรเดบิต|credit ?card|debit ?card|visa|master ?card|jcb)/i;
const BANK_CTX = /(บัญชี|ธนาคาร|กสิกร|กรุงเทพ|กรุงไทย|ไทยพาณิชย์|กรุงศรี|ทหารไทย|ทีทีบี|ออมสิน|ธ\.?ก\.?ส|kbank|scb|ktb|bbl|ttb|gsb|krungsri|account)/i;
const PASSPORT_CTX = /(พาสปอร์ต|หนังสือเดินทาง|passport)/i;

/**
 * ตรวจข้อมูลส่วนบุคคลตามรูปแบบของไทย (คืนค่าที่ปิดบังแล้ว ไม่เก็บค่าจริง)
 * เลือก "ส่งให้ผู้ดูแลตรวจ" มากกว่าปล่อยผ่าน: ตัวเลข 13 หลักที่คล้ายเลขบัตรประชาชนถูกจับแม้ checksum ไม่ถูก
 * เพราะผู้ใช้มักพิมพ์เลขผิดหรือเลขทดสอบ และเลข 13 หลักแทบไม่จำเป็นต้องอยู่ใน Prompt
 */
export function findPII(input: string): { kind: string; excerpt: string }[] {
  const text = arabicDigits(input);
  const found: { kind: string; excerpt: string }[] = [];
  const mask = (s: string) => (s.length <= 4 ? "****" : s.slice(0, 2) + "*".repeat(Math.max(2, s.length - 4)) + s.slice(-2));
  const add = (kind: string, raw: string) => found.push({ kind, excerpt: mask(raw.replace(/\D/g, "")) });

  // เลขบัตรประชาชน / บัตรเครดิต (13–19 หลัก อาจมีช่องว่างหรือขีด)
  for (const m of text.matchAll(/(?<!\d)\d(?:[\s-]?\d){12,18}(?!\d)/g)) {
    const d = m[0].replace(/\D/g, "");
    const idx = m.index ?? 0;
    if (d.length === 13) {
      const technical = near(text, idx, /(timestamp|unix|epoch|isbn|barcode|บาร์โค้ด|order|ออเดอร์|tracking|พัสดุ)/i, 25);
      if (isThaiNationalId(d) || near(text, idx, ID_CTX) || /^\d-\d{4}-\d{5}-\d{2}-\d$/.test(m[0]) || (/^[1-8]/.test(d) && !technical)) add("เลขบัตรประชาชน", d);
    } else if (d.length >= 14 && d.length <= 19 && ((luhn(d) && /^[3-6]/.test(d)) || near(text, idx, CARD_CTX))) add("เลขบัตรเครดิต", d);
    else if (d.length === 16 && near(text, idx, CARD_CTX)) add("เลขบัตรเครดิต", d);
  }
  // บัตรเครดิต 16 หลักที่ไม่ได้อยู่ในรูป 13–19 ต่อเนื่อง ถูกจับข้างบนแล้ว
  // เบอร์มือถือ (06/08/09) และเบอร์บ้าน (02–07) รวม +66
  for (const m of text.matchAll(/(?:\+66[\s-]?|(?<!\d)0)[689](?:[\s.-]?\d){8}(?!\d)/g)) add("เบอร์โทรศัพท์", m[0]);
  for (const m of text.matchAll(/(?:\+66[\s-]?|(?<!\d)0)[2-7](?:[\s.-]?\d){7}(?!\d)/g)) add("เบอร์โทรศัพท์", m[0]);
  // อีเมล (ยกเว้นโดเมนตัวอย่าง)
  for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
    if (/@(example|test|email|domain)\.(com|org|net)$/i.test(m[0])) continue;
    found.push({ kind: "อีเมล", excerpt: m[0].replace(/^(.{2}).*(@.*)$/, "$1***$2") });
  }
  // เลขบัญชีธนาคาร: รูปแบบ xxx-x-xxxxx-x หรือ 10–12 หลักที่มีคำว่าบัญชี/ชื่อธนาคารอยู่ก่อนหน้า
  for (const m of text.matchAll(/(?<!\d)\d{3}-\d-\d{5}-\d(?!\d)/g)) add("เลขบัญชีธนาคาร", m[0]);
  for (const m of text.matchAll(/(?<![\d-])\d(?:[\s-]?\d){9,11}(?![\d-])/g)) {
    const d = m[0].replace(/\D/g, "");
    if (/^0[2-9]/.test(d) && d.length <= 10) continue; // เป็นเบอร์โทร ถูกจับข้างบนแล้ว
    if (near(text, m.index ?? 0, BANK_CTX) && !found.some((f) => f.kind === "เลขบัญชีธนาคาร")) add("เลขบัญชีธนาคาร", d);
  }
  // หนังสือเดินทาง
  for (const m of text.matchAll(/\b[A-Za-z]{1,2}\d{6,8}\b/g)) if (near(text, m.index ?? 0, PASSPORT_CTX)) add("เลขหนังสือเดินทาง", m[0]);
  // LINE ID
  for (const m of text.matchAll(/(?:line\s?id|ไอดีไลน์|ไลน์\s?ไอดี|(?<!ออน)ไลน์\s*[:：])\s*[:：]?\s*@?([a-z0-9._-]{4,})/gi)) found.push({ kind: "LINE ID", excerpt: m[1].slice(0, 2) + "***" });
  // ที่อยู่: พบองค์ประกอบที่อยู่ ≥ 3 อย่าง และมีบ้านเลขที่หรือรหัสไปรษณีย์
  const addr = [
    /(บ้านเลขที่|เลขที่)\s*\d+/, /หมู่(ที่)?\s*\d+/, /(ซอย|ซ\.)\s*\S/, /(ถนน|ถ\.)\s*\S/,
    /(ตำบล|ต\.|แขวง)\s*\S/, /(อำเภอ|อ\.|เขต)\s*\S/, /(จังหวัด|จ\.)\s*\S/, /(?<!\d)[1-9]\d{4}(?!\d)/,
  ].filter((r) => r.test(text)).length;
  if (addr >= 3 && (/(บ้านเลขที่|เลขที่)\s*\d+/.test(text) || /(?<!\d)[1-9]\d{4}(?!\d)/.test(text))) found.push({ kind: "ที่อยู่", excerpt: "บ้านเลขที่/ตำบล/อำเภอ…" });

  // ตัดรายการซ้ำ (ค่าเดียวกันถูกจับหลายรูปแบบ)
  const seen = new Set<string>();
  return found.filter((f) => (seen.has(f.kind + f.excerpt) ? false : (seen.add(f.kind + f.excerpt), true)));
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
  const trusted =
    host === "github.com"
      ? TRUSTED_GITHUB_OWNERS.includes(u.pathname.split("/")[1]?.toLowerCase() ?? "")
      : TRUSTED_LINK_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  if (!trusted) {
    return {
      source: "rule",
      code: "link_untrusted",
      label: "ลิงก์ไม่ได้อยู่ในรายชื่อแหล่งทางการ — รอผู้ดูแลตรวจสอบ",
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

/**
 * หาสำนวนที่ต้องอ่านทั้งวลี ตรวจทีละบรรทัดทั้งแบบปกติและแบบตัดช่องว่าง
 * (ถ้าตัดช่องว่างทั้งข้อความ คำจากคนละบรรทัดจะถูกอ่านรวมเป็นวลีเดียว)
 */
function findPhrase(text: string, patterns: RegExp[] = []): { excerpt?: string } | null {
  if (!patterns.length) return null;
  for (const raw of text.split(/\r?\n/)) {
    const line = normalize(raw);
    for (const re of patterns) {
      const m = re.exec(line);
      if (m) return { excerpt: excerptAround(raw, m.index, m[0].length) };
    }
    const flat = squash(raw);
    if (patterns.some((re) => re.test(flat))) return {};
  }
  return null;
}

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
    if (hitIdx < 0) {
      const broad = findPhrase(text, p.reviewPatterns);
      if (broad) reasons.push({ source: "rule", code: p.code, label: p.title, severity: "review", law: p.law, excerpt: broad.excerpt });
      continue;
    }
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
  const exposed = findPhrase(text, PII_POLICY.reviewPatterns);
  if (pii.length || exposed) {
    reasons.push({
      source: "rule",
      code: PII_POLICY.code,
      label: `${PII_POLICY.title}: ${[...new Set([...pii.map((x) => x.kind), ...(exposed ? ["เปิดเผยข้อมูลของผู้อื่น"] : [])])].join(", ")}`,
      severity: PII_POLICY.severity,
      law: PII_POLICY.law,
      // ถ้ามีเลขหรือเบอร์จริง แสดงเฉพาะค่าที่ปิดบังแล้ว
      excerpt: pii.length ? pii.map((x) => x.excerpt).slice(0, 3).join(", ") : exposed?.excerpt,
    });
  }
  return reasons;
}
