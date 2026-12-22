/**
 * ระบบ Reward: XP → เลเวล → เหรียญตรา / สิทธิ์รับรางวัล
 * ไฟล์นี้เป็นฟังก์ชันบริสุทธิ์ (ไม่แตะฐานข้อมูล) ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และหน้าเว็บ และทดสอบได้ง่าย
 */

export type XpKind =
  | "post_published"
  | "post_quality"
  | "rating_received"
  | "copy_received"
  | "practice_passed"
  | "ethics_correct"
  | "daily_visit"
  | "comment"
  | "report_confirmed";

export interface XpRule {
  points: number;
  label: string;
  /** จำกัดจำนวนครั้งต่อวันต่อผู้ใช้ (ไม่ระบุ = ไม่จำกัด แต่ยังกันซ้ำด้วย refKey) */
  dailyCap?: number;
}

/** เกณฑ์ที่ถือว่าโพสต์มีคุณภาพ — ตรวจทุกครั้งที่มีผู้ให้คะแนน */
export const QUALITY = { minVotes: 3, minAvg: 4 } as const;
export const isQualityPost = (ratingSum: number, ratingCount: number) => ratingCount >= QUALITY.minVotes && ratingSum / ratingCount >= QUALITY.minAvg;

export const XP_RULES: Record<XpKind, XpRule> = {
  // ให้แต้มกับ "คุณภาพ" มากกว่า "จำนวน": เผยแพร่ได้ 5 XP และได้เพิ่มอีก 15 XP เมื่อผู้ใช้คนอื่นยืนยันว่าดีจริง
  post_published: { points: 5, label: "โพสต์ผ่านการคัดกรองและเผยแพร่", dailyCap: 3 },
  post_quality: { points: 15, label: `โพสต์ได้คะแนนเฉลี่ย ${QUALITY.minAvg} ขึ้นไป จากผู้ให้คะแนนอย่างน้อย ${QUALITY.minVotes} คน (ครั้งเดียวต่อโพสต์)` },
  rating_received: { points: 3, label: "โพสต์ของคุณได้ 4-5 ดาว", dailyCap: 30 },
  copy_received: { points: 1, label: "มีคนคัดลอก Prompt ของคุณ", dailyCap: 30 },
  practice_passed: { points: 10, label: "ผ่านโจทย์ฝึกซ้อมครบทุกองค์ประกอบ" },
  ethics_correct: { points: 3, label: "ตอบแบบฝึกจริยธรรมถูก" },
  daily_visit: { points: 2, label: "เข้าใช้งานรายวัน", dailyCap: 1 },
  comment: { points: 1, label: "แสดงความคิดเห็น", dailyCap: 5 },
  report_confirmed: { points: 5, label: "รายงานเนื้อหาผิดกฎได้ถูกต้อง", dailyCap: 5 },
};

export const LEVELS = [
  { level: 1, min: 0, name: "มือใหม่หัดสั่ง" },
  { level: 2, min: 30, name: "นักลองผิดลองถูก" },
  { level: 3, min: 100, name: "นักเรียบเรียงคำสั่ง" },
  { level: 4, min: 250, name: "นักออกแบบ Prompt" },
  { level: 5, min: 500, name: "ผู้ชำนาญ Prompt" },
  { level: 6, min: 900, name: "ช่างฝีมือ Prompt" },
  { level: 7, min: 1500, name: "พี่เลี้ยงชุมชน" },
  { level: 8, min: 2400, name: "ปรมาจารย์ Prompt" },
  { level: 9, min: 3600, name: "ตำนาน ThaiPrompt" },
] as const;

export function levelFor(xp: number) {
  let cur: (typeof LEVELS)[number] = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.min) cur = l;
  const next = LEVELS.find((l) => l.min > xp) ?? null;
  const progress = next ? (xp - cur.min) / (next.min - cur.min) : 1;
  return { ...cur, next, progress: Math.max(0, Math.min(1, progress)), toNext: next ? next.min - xp : 0 };
}

export interface BadgeInput {
  xp: number;
  publishedPosts: number;
  bestPostRating: number;
  bestPostVotes: number;
  totalCopies: number;
  practicePassed: number;
  comments: number;
}

export interface Badge {
  id: string;
  label: string;
  desc: string;
  earned: boolean;
}

export function badgesFor(s: BadgeInput): Badge[] {
  return [
    { id: "newcomer", label: "สมาชิกใหม่", desc: "เข้าร่วมชุมชน ThaiPrompt", earned: true },
    { id: "first-post", label: "โพสต์แรก", desc: "เผยแพร่โพสต์แรกสำเร็จ", earned: s.publishedPosts >= 1 },
    { id: "popular", label: "ผู้สร้างยอดนิยม", desc: "มีโพสต์คะแนนเฉลี่ย 4.5 ขึ้นไป จากผู้ให้คะแนนอย่างน้อย 10 คน", earned: s.bestPostRating >= 4.5 && s.bestPostVotes >= 10 },
    { id: "copied-100", label: "ถูกใช้ 100 ครั้ง", desc: "Prompt ของคุณถูกคัดลอกรวม 100 ครั้ง", earned: s.totalCopies >= 100 },
    { id: "practitioner", label: "นักฝึกซ้อม", desc: "ผ่านโจทย์ฝึกซ้อมอย่างน้อย 4 โจทย์", earned: s.practicePassed >= 4 },
    { id: "helper", label: "ผู้ช่วยชุมชน", desc: "แสดงความคิดเห็นที่เป็นประโยชน์ 10 ครั้ง", earned: s.comments >= 10 },
  ];
}

/** คะแนน Trending: ถ่วงน้ำหนักการกระทำ และลดทอนตามอายุวัน (time decay) */
export const TREND_WEIGHTS = { copies: 1, bookmarks: 3, ratings: 2, views: 0.05 } as const;
export const TREND_DECAY = 0.8;

export function trendScore(days: { daysAgo: number; copies: number; bookmarks: number; ratings: number; views: number }[]) {
  return days.reduce((sum, d) => {
    const raw =
      d.copies * TREND_WEIGHTS.copies +
      d.bookmarks * TREND_WEIGHTS.bookmarks +
      d.ratings * TREND_WEIGHTS.ratings +
      d.views * TREND_WEIGHTS.views;
    return sum + raw * Math.pow(TREND_DECAY, Math.max(0, d.daysAgo));
  }, 0);
}
