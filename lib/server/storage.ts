import "server-only";
import { getDb } from "@/lib/db";
import { uploads, type ModerationResult } from "@/lib/db/schema";
import { moderateWithOpenAI, openAIModerationEnabled } from "@/lib/moderation/openai";
import { decide } from "@/lib/moderation";
import { randomId } from "./crypto";
import { bad } from "./http";

export const MAX_UPLOAD_BYTES = 2.5 * 1024 * 1024;

/** ตรวจชนิดไฟล์จาก magic bytes (ไม่เชื่อ Content-Type หรือนามสกุลที่ผู้ใช้ส่งมา) */
export function sniffImage(buf: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * บันทึกรูปที่ผู้ใช้อัปโหลด
 * ลำดับ: ตรวจชนิดไฟล์ → คัดกรองเนื้อหา (OpenAI ด้วย base64 ยังไม่เก็บไฟล์ที่ใด) → ผ่านแล้วจึงเก็บ
 * - รูปที่ถูกบล็อก "ไม่ถูกเก็บเลย" ทั้งใน Blob และฐานข้อมูล จึงไม่มี URL สาธารณะหลุดออกไป
 * - มี BLOB_READ_WRITE_TOKEN (Vercel Blob) → อัปโหลดขึ้น Blob แล้วเก็บ URL
 * - ไม่มี → เก็บไบต์ในตาราง uploads แล้วเสิร์ฟผ่าน /api/images/[id] (เหมาะกับการทดสอบ)
 * - รูปที่อัปโหลดแล้วไม่ได้ใช้เกิน 24 ชม. ถูกลบโดยงานบำรุงรักษา (lib/server/maintenance.ts)
 */
export async function saveUpload(ownerId: string, buf: Buffer, deps: { moderateImage?: typeof moderateImage } = {}) {
  if (buf.length > MAX_UPLOAD_BYTES) throw bad("รูปใหญ่เกิน 2.5 MB");
  const mime = sniffImage(buf);
  if (!mime) throw bad("รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP");

  // 1) คัดกรองก่อนเก็บ
  const moderation = await (deps.moderateImage ?? moderateImage)(buf, mime);
  if (moderation?.decision === "block") {
    throw bad("รูปนี้ไม่ผ่านการคัดกรองเนื้อหา (" + moderation.reasons.map((r) => r.label).join(", ") + ")");
  }

  // 2) ผ่านแล้วจึงเก็บไฟล์
  const id = randomId(16);
  let url = `/api/images/${id}`;
  let data: Buffer | null = buf;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`posts/${id}.${EXT[mime]}`, buf, {
      access: "public",
      contentType: mime,
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    url = blob.url;
    data = null;
  }

  const db = await getDb();
  await db.insert(uploads).values({ id, ownerId, url, mime, bytes: buf.length, data, moderation });
  return { id, url, moderation };
}

/** คัดกรองรูปด้วย OpenAI (ส่งเป็น data URL) — AI ล้มเหลว → review ให้ผู้ดูแลตรวจ, ไม่ได้ตั้งค่า → null */
export async function moderateImage(buf: Buffer, mime: string): Promise<ModerationResult | null> {
  if (!openAIModerationEnabled()) return null;
  try {
    const r = await moderateWithOpenAI({ text: "", imageUrls: [`data:${mime};base64,${buf.toString("base64")}`] });
    return { decision: decide(r.reasons), reasons: r.reasons, ai: r.ai, checkedAt: new Date().toISOString() };
  } catch (e) {
    return {
      decision: "review",
      reasons: [{ source: "ai", code: "ai_unavailable", label: "ระบบ AI ตรวจรูปไม่สำเร็จ — ส่งให้ผู้ดูแลตรวจแทน", severity: "review" }],
      ai: null,
      aiError: (e as Error).message,
      checkedAt: new Date().toISOString(),
    };
  }
}
