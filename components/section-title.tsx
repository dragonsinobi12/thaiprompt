import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** ไอคอนนำหน้าหัวข้อหลักของหน้าแรก (ตกแต่งอย่างเดียว ไม่อ่านออกเสียง) */
export function SectionIcon({ Icon, className }: { Icon: LucideIcon; className?: string }) {
  return (
    <span aria-hidden className={cn("section-icon grid h-10 w-10 shrink-0 place-items-center rounded-[28%]", className)}>
      <Icon className="h-[21px] w-[21px]" />
    </span>
  );
}
