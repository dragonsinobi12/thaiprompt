import { Bot, Puzzle, Sparkles, type LucideIcon } from "lucide-react";
import { SKILL_LABEL, type PostType } from "@/lib/data";

export const TYPE_META: Record<
  PostType,
  { label: string; Icon: LucideIcon; text: string; bg: string; border: string }
> = {
  prompt: {
    label: "PROMPT",
    Icon: Sparkles,
    text: "text-type-prompt",
    bg: "bg-type-prompt/12",
    border: "border-l-type-prompt",
  },
  extension: {
    label: SKILL_LABEL,
    Icon: Puzzle,
    text: "text-type-ext",
    bg: "bg-type-ext/12",
    border: "border-l-type-ext",
  },
  ai: {
    label: "เคล็ดลับ AI",
    Icon: Bot,
    text: "text-type-ai",
    bg: "bg-type-ai/12",
    border: "border-l-type-ai",
  },
};
