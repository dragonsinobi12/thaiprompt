import "server-only";
import type { ModerationReason, ModerationResult } from "@/lib/db/schema";

/**
 * OpenAI Moderation API (omni-moderation-latest) — ใช้ฟรี รองรับหลายภาษารวมถึงไทย และตรวจรูปภาพได้
 * https://platform.openai.com/docs/guides/moderation
 */
const MODEL = process.env.OPENAI_MODERATION_MODEL || "omni-moderation-latest";

const LABELS: Record<string, string> = {
  sexual: "เนื้อหาทางเพศ",
  "sexual/minors": "เนื้อหาทางเพศเกี่ยวกับผู้เยาว์",
  harassment: "การคุกคาม",
  "harassment/threatening": "ข่มขู่คุกคาม",
  hate: "ความเกลียดชัง",
  "hate/threatening": "ความเกลียดชังพร้อมการข่มขู่",
  illicit: "สนับสนุนการกระทำผิดกฎหมาย",
  "illicit/violent": "สนับสนุนความรุนแรงที่ผิดกฎหมาย",
  "self-harm": "การทำร้ายตนเอง",
  "self-harm/intent": "เจตนาทำร้ายตนเอง",
  "self-harm/instructions": "วิธีทำร้ายตนเอง",
  violence: "ความรุนแรง",
  "violence/graphic": "ภาพความรุนแรงโจ่งแจ้ง",
};

/** หมวดที่ต้องปิดกั้นทันทีเมื่อถูกตั้งธง */
const BLOCK_CATEGORIES = new Set(["sexual/minors", "self-harm/instructions", "illicit/violent", "hate/threatening"]);
/** หมวดอ่อนไหวที่ต้องปิดกั้นแม้คะแนนต่ำกว่าเกณฑ์ตั้งธงของ OpenAI */
const STRICT_THRESHOLDS: Record<string, number> = { "sexual/minors": 0.2 };

export const openAIModerationEnabled = () => !!process.env.OPENAI_API_KEY;

interface OAResult {
  flagged: boolean;
  categories: Record<string, boolean>;
  category_scores: Record<string, number>;
}

export async function moderateWithOpenAI(input: { text: string; imageUrls?: string[] }): Promise<{
  reasons: ModerationReason[];
  ai: NonNullable<ModerationResult["ai"]>;
}> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY not set");

  const parts: unknown[] = input.text.trim() ? [{ type: "text", text: input.text.slice(0, 10000) }] : [];
  for (const url of input.imageUrls ?? []) parts.push({ type: "image_url", image_url: { url } });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Number(process.env.MODERATION_TIMEOUT_MS || 8000));
  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: MODEL, input: parts }),
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new Error(`OpenAI moderation HTTP ${res.status}`);
  const data = (await res.json()) as { results: OAResult[] };
  return interpretOpenAI(data.results ?? []);
}

/** แยกออกมาเพื่อทดสอบได้โดยไม่ต้องเรียก API จริง */
export function interpretOpenAI(results: OAResult[]) {
  const scores: Record<string, number> = {};
  const flaggedCats = new Set<string>();
  let flagged = false;
  for (const r of results) {
    flagged ||= r.flagged;
    for (const [k, v] of Object.entries(r.category_scores ?? {})) scores[k] = Math.max(scores[k] ?? 0, v);
    for (const [k, v] of Object.entries(r.categories ?? {})) if (v) flaggedCats.add(k);
  }
  for (const [k, t] of Object.entries(STRICT_THRESHOLDS)) if ((scores[k] ?? 0) >= t) flaggedCats.add(k);

  const reasons: ModerationReason[] = [...flaggedCats].map((c) => ({
    source: "ai",
    code: `openai:${c}`,
    label: `AI ตรวจพบ: ${LABELS[c] ?? c}`,
    severity: BLOCK_CATEGORIES.has(c) ? "block" : "review",
    score: Math.round((scores[c] ?? 0) * 1000) / 1000,
  }));

  const topCategories = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, score]) => ({ name, score: Math.round(score * 1000) / 1000 }));

  return { reasons, ai: { provider: "openai", model: MODEL, flagged: flagged || flaggedCats.size > 0, topCategories } };
}
