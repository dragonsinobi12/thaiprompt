import { Clock, ShieldAlert, ShieldCheck } from "lucide-react";
import type { PostStatus } from "@/lib/data";
import { cn } from "@/lib/utils";

const MAP: Record<PostStatus, { label: string; cls: string; Icon: typeof Clock }> = {
  published: { label: "เผยแพร่แล้ว", cls: "bg-type-prompt/15 text-type-prompt", Icon: ShieldCheck },
  pending: { label: "รอผู้ดูแลตรวจ", cls: "bg-gold/15 text-gold", Icon: Clock },
  rejected: { label: "ไม่ผ่านการตรวจ", cls: "bg-destructive/15 text-destructive", Icon: ShieldAlert },
  removed: { label: "ถูกนำออก", cls: "bg-destructive/15 text-destructive", Icon: ShieldAlert },
};

export function StatusBadge({ status, className }: { status: PostStatus; className?: string }) {
  const m = MAP[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold", m.cls, className)}>
      <m.Icon className="h-3 w-3" /> {m.label}
    </span>
  );
}
