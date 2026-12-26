import { Bot, Puzzle, Sparkles, type LucideIcon } from "lucide-react";
import { SKILL_LABEL, type PostType } from "@/lib/data";

export const TYPE_META: Record<PostType, { label: string; Icon: LucideIcon; text: string }> = {
  prompt: { label: "Prompt", Icon: Sparkles, text: "text-type-prompt" },
  extension: { label: SKILL_LABEL, Icon: Puzzle, text: "text-type-ext" },
  ai: { label: "เคล็ดลับ AI", Icon: Bot, text: "text-type-ai" },
};
