"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Home, Plus, Target, User, type LucideIcon } from "lucide-react";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

/** แถบเมนูล่าง (มือถือและแท็บเล็ต) — ซ่อนในหน้าสร้างโพสต์ เพราะที่เดียวกันเป็นปุ่มเผยแพร่ */
export function BottomNav() {
  const pathname = usePathname();
  const { openCompose, user, goHome } = useApp();
  if (pathname === "/create") return null;

  const link = (href: string, Icon: LucideIcon, label: string, active = pathname === href) => (
    <Link
      href={href}
      onClick={href === "/" ? goHome : undefined}
      aria-current={active ? "page" : undefined}
      className={cn("flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 text-[12px] font-medium", active ? "text-primary" : "text-muted-foreground")}
    >
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
  const profileHref = user ? `/u/${user.handle}` : "/profile";
  return (
    <nav aria-label="เมนูหลัก (มือถือ)" className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex max-w-xl items-center">
        {link("/", Home, "หน้าแรก")}
        {link("/practice", Target, "ฝึกซ้อม")}
        <button type="button" onClick={openCompose} aria-label="สร้างโพสต์" className="mx-2 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <Plus className="h-6 w-6" />
        </button>
        {link("/trending", Flame, "มาแรง")}
        {link(profileHref, User, "โปรไฟล์", pathname === profileHref)}
      </div>
    </nav>
  );
}
