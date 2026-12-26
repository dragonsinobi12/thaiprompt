import type { MouseEventHandler } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function BackLink({ href = "/", label = "กลับหน้าแรก", className = "mb-4", onClick }: { href?: string; label?: string; className?: string; onClick?: MouseEventHandler<HTMLAnchorElement> }) {
  return (
    <Link href={href} onClick={onClick} className={cn("inline-flex min-h-9 items-center gap-1.5 text-[14.5px] font-medium text-muted-foreground hover:text-foreground", className)}>
      <ArrowLeft className="h-4 w-4" /> {label}
    </Link>
  );
}
