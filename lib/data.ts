/**
 * ข้อมูลคงที่ของระบบ (หมวดหมู่ แท็ก AI แบบฝึก) และชนิดข้อมูลที่ฝั่งหน้าเว็บใช้
 * ข้อมูลโพสต์จริงอยู่ในฐานข้อมูล — ดู lib/db/schema.ts และ scripts/seed-data.ts
 */
import type { ModerationResult, PostStatus, PostType } from "./db/schema";
export type { PostStatus, PostType };

export interface PostComment {
  id: string;
  who: string;
  handle: string;
  image: string | null;
  frame: string | null;
  demo?: boolean;
  at: string;
  text: string;
  mine?: boolean;
  /** จำนวนคนที่กดถูกใจ และผู้ชมกดถูกใจแล้วหรือยัง */
  likes?: number;
  liked?: boolean;
}

export interface Author {
  id: string | null;
  name: string;
  handle: string;
  image: string | null;
  level: number;
  official: boolean;
  /** บัญชีจำลองจากข้อมูลทดสอบ */
  demo?: boolean;
  frame: string | null;
}

/** ทดสอบ Prompt กับ AI ตัวไหน เมื่อไร (มีเฉพาะโพสต์ทางการที่มีผลทดสอบบันทึกไว้) */
export interface TestedWith {
  model: string;
  at: string;
}
export interface TestEvidence extends TestedWith {
  /** ข้อความที่ส่งให้ AI จริง (เติมข้อมูลตัวอย่างแล้ว) */
  prompt: string;
  answer: string;
}

/** โพสต์ในรูปแบบที่ส่งให้หน้าเว็บ (ไม่มีข้อมูลภายในอย่างผลการคัดกรองแบบเต็ม เว้นแต่เป็นเจ้าของ/ผู้ดูแล) */
export interface PostView {
  id: string;
  type: PostType;
  title: string;
  body: string;
  cat: string;
  ai: string;
  professions: string[];
  image: string | null;
  link: string | null;
  pros: string[];
  cons: string[];
  steps: string[];
  difficulty: number | null;
  author: Author;
  status: PostStatus;
  rating: number;
  votes: number;
  copies: number;
  bookmarks: number;
  commentCount: number;
  createdAt: string;
  /** วันที่เนื้อหาเปลี่ยนล่าสุด (เท่ากับวันเผยแพร่ถ้ายังไม่เคยแก้) */
  updatedAt: string;
  tested: TestedWith | null;
  /* เฉพาะผู้ใช้ที่ล็อกอิน */
  bookmarked: boolean;
  myRating: number;
  mine: boolean;
  /* เฉพาะเจ้าของโพสต์/ผู้ดูแล */
  moderation?: ModerationResult | null;
  rejectReason?: string | null;
}

export interface RubricItem {
  key: string;
  label: string;
  hint: string;
  /** คำหรือรูปแบบที่บอกว่ามีองค์ประกอบนี้แล้ว (คำไทยที่กำกวมดู GUARDED ใน lib/practice.ts) */
  kws: (string | RegExp)[];
}
export interface PracticeTask {
  id: string;
  level: "พื้นฐาน" | "ประยุกต์" | "ขั้นสูง";
  topic: string;
  brief: string;
  rubric: RubricItem[];
  /** ตัวอย่าง Prompt ที่ครบทุกองค์ประกอบ แสดงหลังผู้เรียนลองทำแล้ว */
  example: string;
}
export interface EthicsQ {
  risk: string;
  q: string;
  opts: { t: string; ok: boolean }[];
  why: string;
}

export const TAGS_AI = ["ChatGPT", "Claude", "Gemini", "Midjourney", "Copilot", "DeepSeek", "Grok", "Stable Diffusion", "อื่น ๆ"];
export const CATEGORIES = ["งาน/เอกสาร", "การตลาด", "เขียนโค้ด", "รูปภาพ", "การเรียน", "แปลภาษา", "วิดีโอ/คอนเทนต์", "ธุรกิจ"];
/** ชื่อที่ผู้ใช้เห็นของโพสต์ชนิด extension: แนะนำ Agent Skill ที่ติดตั้งให้ AI (เปลี่ยนคำที่นี่ที่เดียว) */
export const SKILL_LABEL = "สกิลเสริม AI";
export const TITLE_MAX = 70;
export const TITLE_WARN = 56;
export const BODY_MAX = 6000;

/** keyword -> แท็กที่แนะนำ (กด Tab เพื่อรับ) */
export const GUIDE: { kw: string[]; tags: string[] }[] = [
  {
    "kw": [
      "สรุป",
      "ย่อ",
      "เอกสาร",
      "รายงาน",
      "ประชุม"
    ],
    "tags": [
      "งาน/เอกสาร",
      "ChatGPT"
    ]
  },
  {
    "kw": [
      "อีเมล",
      "เมล",
      "จดหมาย",
      "สุภาพ",
      "ลูกค้า"
    ],
    "tags": [
      "งาน/เอกสาร",
      "Claude"
    ]
  },
  {
    "kw": [
      "แคปชั่น",
      "โฆษณา",
      "ขาย",
      "โพสต์",
      "การตลาด",
      "คอนเทนต์"
    ],
    "tags": [
      "การตลาด",
      "ChatGPT"
    ]
  },
  {
    "kw": [
      "โค้ด",
      "code",
      "bug",
      "บั๊ก",
      "ฟังก์ชัน",
      "python",
      "react",
      "โปรแกรม"
    ],
    "tags": [
      "เขียนโค้ด",
      "Copilot"
    ]
  },
  {
    "kw": [
      "รูป",
      "ภาพ",
      "วาด",
      "ภาพประกอบ",
      "โลโก้",
      "ดีไซน์"
    ],
    "tags": [
      "รูปภาพ",
      "Midjourney"
    ]
  },
  {
    "kw": [
      "เรียน",
      "สอน",
      "ติว",
      "ข้อสอบ",
      "การบ้าน",
      "อธิบาย"
    ],
    "tags": [
      "การเรียน",
      "Gemini"
    ]
  },
  {
    "kw": [
      "แปล",
      "translate",
      "ภาษาอังกฤษ"
    ],
    "tags": [
      "แปลภาษา",
      "Claude"
    ]
  }
];

/** คำค้นแนะนำเมื่อช่องค้นหาว่าง (ไม่ใช่สถิติจริง) */
export const SUGGESTED_SEARCHES = ["สรุปเอกสารยาว", "เขียนอีเมลลูกค้า", "แคปชั่นขายของ", "อธิบายโค้ดให้เข้าใจ", "ภาพประกอบสไตล์ไทย"];

export { ETHICS, PRACTICE_TASKS } from "./practice-tasks";
