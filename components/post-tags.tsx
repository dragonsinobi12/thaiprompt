import { Bot, type LucideIcon } from "lucide-react";
import { artFor } from "@/lib/category-art";
import { cn } from "@/lib/utils";
import { categoryIcon } from "@/components/category-art";

function Tag({ Icon, kind, children, tint, large, showKind }: { Icon: LucideIcon; kind: string; children: string; tint?: string; large?: boolean; showKind?: boolean }) {
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1.5 rounded-[7px] bg-secondary font-medium text-foreground", large ? "px-2.5 py-1 text-[14.5px]" : "px-2 py-0.5 text-[13.5px]")}>
      <Icon
        aria-hidden
        style={tint ? ({ "--tint": tint } as React.CSSProperties) : undefined}
        className={cn("shrink-0", large ? "h-4 w-4" : "h-3.5 w-3.5", tint ? "text-[color-mix(in_srgb,var(--tint)_75%,black)] dark:text-[color-mix(in_srgb,var(--tint)_50%,white)]" : "text-muted-foreground")}
      />
      <span className="truncate"><span className={showKind ? undefined : "sr-only"}>{kind} </span>{children}</span>
    </span>
  );
}

/**
 * ป้ายบอกว่าใช้กับ AI ตัวไหน และเป็นงานประเภทใด — ใช้ทั้งบนการ์ดและหน้าโพสต์
 * เป็นป้ายบอกข้อมูล กดไม่ได้ จึงไม่ใช้ # และไม่มีขอบเหมือนปุ่ม แยกสองเรื่องด้วยไอคอน ไม่ได้พึ่งสีอย่างเดียว
 */
export function PostTags({ ai, cat, large, className }: { ai?: string; cat?: string; large?: boolean; className?: string }) {
  if (!ai && !cat) return null;
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {ai && <Tag Icon={Bot} kind="ใช้กับ" large={large} showKind={large}>{ai}</Tag>}
      {cat && <Tag Icon={categoryIcon(cat)} kind="ประเภทงาน" tint={artFor(cat).hue[0]} large={large}>{cat}</Tag>}
    </span>
  );
}
