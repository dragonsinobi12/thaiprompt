import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export const DEMO_HINT = "บัญชีจำลองสำหรับทดสอบระบบ ไม่ใช่ผู้ใช้จริง";

/** ป้ายกำกับบัญชีจำลอง (ข้อมูลทดสอบ) — ให้ผู้ชมรู้ว่าไม่ใช่ผู้ใช้จริง */
export function DemoBadge({ className, long }: { className?: string; long?: boolean }) {
  return (
    <span
      title={DEMO_HINT}
      className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-gold/60 bg-gold/10 px-2 py-px text-[12px] font-semibold leading-tight text-gold", className)}
    >
      <FlaskConical className="h-3 w-3" aria-hidden />
      {long ? "บัญชีจำลองสำหรับทดสอบ" : "จำลอง"}
    </span>
  );
}
