/** กติกาตรวจข้อมูลชุดเดียวที่ใช้ทั้งฝั่งหน้าเว็บและเซิร์ฟเวอร์ */
import { z } from "zod";
import { BODY_MAX, CATEGORIES, TAGS_AI, TITLE_MAX } from "./data";
import { PROFESSION_IDS } from "./professions";

const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
const text = (min: number, max: number, label: string) =>
  z
    .string({ required_error: `ยังไม่ได้ใส่${label}` })
    .transform(clean)
    .pipe(z.string().min(min, `${label}สั้นเกินไป (อย่างน้อย ${min} ตัวอักษร)`).max(max, `${label}ยาวเกิน ${max} ตัวอักษร`));

const lineList = (maxItems: number, maxLen: number, label: string) =>
  z
    .array(z.string().transform(clean))
    .transform((a) => a.filter(Boolean))
    .pipe(z.array(z.string().max(maxLen, `${label}แต่ละข้อยาวไม่เกิน ${maxLen} ตัวอักษร`)).max(maxItems, `${label}ได้ไม่เกิน ${maxItems} ข้อ`));

export const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  }, "ลิงก์ต้องขึ้นต้นด้วย https:// และเปิดได้");

const base = {
  title: text(4, TITLE_MAX, "ชื่อเรื่อง"),
  body: text(10, BODY_MAX, "เนื้อหา"),
  category: z.enum(CATEGORIES as [string, ...string[]], { errorMap: () => ({ message: "เลือกหมวดหมู่ 1 อย่าง" }) }),
  aiTag: z.enum(TAGS_AI as [string, ...string[]], { errorMap: () => ({ message: "เลือกว่าใช้กับ AI ตัวไหน" }) }),
  professions: z
    .array(z.enum(PROFESSION_IDS as [string, ...string[]]))
    .min(1, "เลือกอาชีพที่เหมาะกับโพสต์นี้อย่างน้อย 1 อาชีพ")
    .max(3, "เลือกอาชีพได้ไม่เกิน 3 อาชีพ"),
  uploadId: z.string().regex(/^[a-z0-9]{8,24}$/).nullish(),
  /** แก้ไขโพสต์แล้วกดเอารูปเดิมออก (ไม่ส่งมา = ใช้รูปเดิมต่อ) */
  removeImage: z.boolean().optional(),
};

export const promptInput = z.object({ type: z.literal("prompt"), ...base });
export const extensionInput = z.object({
  type: z.literal("extension"),
  ...base,
  link: httpsUrl,
  pros: lineList(3, 120, "ข้อดี").optional().default([]),
  cons: lineList(3, 120, "ข้อจำกัด").optional().default([]),
  steps: lineList(8, 160, "ขั้นตอน").pipe(z.array(z.string()).min(1, "ใส่วิธีติดตั้งอย่างน้อย 1 ขั้นตอน")),
  difficulty: z.coerce.number().int().min(1).max(3),
});
/** AI Insight สร้างได้เฉพาะผู้ดูแล */
export const insightInput = z.object({ type: z.literal("ai"), ...base });

export const postInput = z.discriminatedUnion("type", [promptInput, extensionInput, insightInput]);
export type PostInput = z.infer<typeof postInput>;

export const commentInput = z.object({ text: text(2, 1000, "ความคิดเห็น") });
export const rateInput = z.object({ stars: z.coerce.number().int().min(1).max(5) });
export const reportInput = z.object({
  reason: z.enum(["illegal", "pii", "spam", "sexual", "harassment", "copyright", "wrong_category", "other"]),
  detail: z.string().max(500).optional().transform((v) => (v ? clean(v) : v)),
});

export const profileInput = z.object({
  name: text(2, 40, "ชื่อที่แสดง").optional(),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "ชื่อผู้ใช้ใช้ได้เฉพาะ a-z, 0-9 และ _ ยาว 3 ถึง 20 ตัว")
    .optional(),
  bio: z.string().max(160, "แนะนำตัวได้ไม่เกิน 160 ตัวอักษร").transform(clean).optional(),
  profession: z.enum(PROFESSION_IDS as [string, ...string[]]).nullable().optional(),
  acceptTerms: z.literal(true).optional(),
  frame: z.string().regex(/^frame-[a-z0-9-]{1,30}$/).nullable().optional(),
});

/** saved = ผลที่ผู้ใช้ต้องการ (กดซ้ำหรือกดเร็วก็ได้ผลเดิม) · ไม่ส่งมา = สลับสถานะ */
export const bookmarkInput = z.object({ saved: z.boolean().optional() });

export const listQuery = z.object({
  tab: z.enum(["all", "prompt", "extension", "ai"]).default("all"),
  cat: z.string().max(40).optional(),
  profession: z.string().max(20).optional(),
  q: z.string().max(100).optional(),
  tags: z.string().max(200).optional(),
  sort: z.enum(["popular", "rating", "new", "trending"]).default("popular"),
  author: z.string().max(30).optional(),
  saved: z.enum(["true", "false", "1", "0"]).transform((v) => v === "true" || v === "1").optional(),
  cursor: z.coerce.number().int().min(0).max(5000).default(0),
  limit: z.coerce.number().int().min(1).max(30).default(12),
});
export type ListQuery = z.infer<typeof listQuery>;
