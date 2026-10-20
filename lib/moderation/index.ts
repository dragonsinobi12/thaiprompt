import "server-only";
import type { ModerationReason, ModerationResult } from "@/lib/db/schema";
import { checkLink, checkRules } from "./rules";
import { moderateWithOpenAI, openAIModerationEnabled } from "./openai";

export { openAIModerationEnabled };

export function decide(reasons: ModerationReason[]): ModerationResult["decision"] {
  if (reasons.some((r) => r.severity === "block")) return "block";
  if (reasons.some((r) => r.severity === "review")) return "review";
  return "allow";
}

/**
 * ตรวจเนื้อหาก่อนเผยแพร่ 2 ชั้น
 * 1) กฎจาก Knowledge Base (เร็ว ทำงานเสมอ)
 * 2) OpenAI Moderation (ถ้าตั้งค่า OPENAI_API_KEY) — หาก AI ล่ม/หมดเวลา ระบบจะไม่ปล่อยผ่านอัตโนมัติ แต่ส่งเข้าคิวผู้ดูแลแทน
 */
export async function moderate(input: {
  text: string;
  link?: string | null;
  imageUrls?: string[];
  /** ผลตรวจรูปที่ทำไว้ตอนอัปโหลดแล้ว */
  priorReasons?: ModerationReason[];
}): Promise<ModerationResult> {
  const reasons: ModerationReason[] = [...checkRules(input.text), ...(input.priorReasons ?? [])];
  const linkReason = checkLink(input.link);
  if (linkReason) reasons.push(linkReason);

  let ai: ModerationResult["ai"] = null;
  let aiError: string | undefined;

  // ถ้ากฎตัดสิน block แล้ว ไม่ต้องเสียเวลาเรียก AI
  if (openAIModerationEnabled() && decide(reasons) !== "block") {
    try {
      const r = await moderateWithOpenAI({ text: input.text, imageUrls: input.imageUrls });
      ai = r.ai;
      reasons.push(...r.reasons);
    } catch (e) {
      aiError = e instanceof Error ? e.message : "unknown";
      reasons.push({ source: "ai", code: "ai_unavailable", label: "ระบบ AI ตรวจไม่สำเร็จ — ส่งให้ผู้ดูแลตรวจแทน", severity: "review" });
    }
  }

  if (process.env.MODERATION_REVIEW_ALL === "true" && !reasons.some((r) => r.severity !== "info")) {
    reasons.push({ source: "rule", code: "review_all", label: "โหมดตรวจทุกโพสต์โดยผู้ดูแล", severity: "review" });
  }

  return { decision: decide(reasons), reasons, ai, aiError, checkedAt: new Date().toISOString() };
}

/** ข้อความสั้นสำหรับแจ้งผู้โพสต์ */
export function summarize(result: ModerationResult) {
  const main = result.reasons.filter((r) => r.severity !== "info");
  if (!main.length) return "";
  return main.map((r) => r.label).join(" · ");
}
