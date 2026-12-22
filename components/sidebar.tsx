"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Bookmark, BriefcaseBusiness, Flame, Gift, Home, LogOut, PenLine, Plus, Shield, Target, User, type LucideIcon } from "lucide-react";
import { levelFor } from "@/lib/rewards";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

/** แถบเมนูด้านซ้าย (เดสก์ท็อป) */
export function Sidebar() {
  const { me, user, openCompose, openPicker, goHome } = useApp();
  const pathname = usePathname();
  const profileHref = user ? `/u/${user.handle}` : "/profile";

  const Item = ({ icon: Icon, label, href, onClick, active }: { icon: LucideIcon; label: string; href?: string; onClick?: () => void; active?: boolean }) => {
    const cls = cn(
      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
      active ? "bg-primary/12 text-primary ring-1 ring-primary/25" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
    );
    const inner = (
      <>
        <Icon className="h-[18px] w-[18px] shrink-0" />
        <span className="truncate">{label}</span>
      </>
    );
    return href ? (
      <Link href={href} onClick={onClick} className={cls} aria-current={active ? "page" : undefined}>{inner}</Link>
    ) : (
      <button type="button" onClick={onClick} className={cls}>{inner}</button>
    );
  };

  const lvl = me ? levelFor(me.xp) : null;

  return (
    <aside className="sticky top-[74px] hidden self-start md:block">
      <nav aria-label="เมนูหลัก" className="glass flex w-60 flex-col gap-1 rounded-2xl p-2">
        <Item icon={Home} label="หน้าแรก" href="/" onClick={goHome} active={pathname === "/"} />
        <Item icon={Target} label="โหมดฝึกซ้อม" href="/practice" active={pathname === "/practice"} />
        <Item icon={Flame} label="มาแรง" href="/trending" active={pathname === "/trending"} />
        <Item icon={BriefcaseBusiness} label="Prompt ตามอาชีพ" onClick={openPicker} />
        <div className="mx-1 my-1 h-px bg-border" />
        <Item icon={Bookmark} label="บันทึกไว้" href="/saved" active={pathname === "/saved"} />
        <Item icon={User} label="โปรไฟล์" href={profileHref} active={pathname.startsWith("/u/") && pathname === profileHref} />
        <Item icon={Gift} label="รางวัล & อันดับ" href="/rewards" active={pathname === "/rewards"} />
        {me?.isAdmin && <Item icon={Shield} label="ผู้ดูแลระบบ" href="/admin" active={pathname === "/admin"} />}
        <div className="mx-1 my-1 h-px bg-border" />
        <Item icon={PenLine} label="สร้างโพสต์" onClick={openCompose} />
        {user && <Item icon={LogOut} label="ออกจากระบบ" onClick={() => void signOut({ callbackUrl: "/" })} />}
        {me && lvl && (
          <Link href="/rewards" className="mx-1 mt-1 rounded-xl border border-border bg-background/40 p-3 hover:border-primary/50">
            <div className="flex items-baseline justify-between text-xs">
              <b className="text-primary">Lv.{lvl.level} {lvl.name}</b>
              <span className="text-muted-foreground">{me.xp} XP</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
              <i className="block h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
            </div>
            {lvl.next && <p className="mt-1.5 text-[11px] text-muted-foreground">อีก {lvl.toNext} XP ถึง Lv.{lvl.next.level}</p>}
          </Link>
        )}
      </nav>
    </aside>
  );
}

/** แถบเมนูล่าง (มือถือ) */
export function BottomNav() {
  const pathname = usePathname();
  const { openCompose, user, goHome } = useApp();
  const link = (href: string, Icon: LucideIcon, label: string, active = pathname === href) => (
    <Link href={href} onClick={href === "/" ? goHome : undefined} aria-current={active ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", active ? "text-primary" : "text-muted-foreground")}>
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
  const profileHref = user ? `/u/${user.handle}` : "/profile";
  return (
    <nav aria-label="เมนูหลัก (มือถือ)" className="fixed inset-x-0 bottom-0 z-50 flex items-end border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      {link("/", Home, "หน้าแรก")}
      {link("/practice", Target, "ฝึกซ้อม")}
      <button type="button" onClick={openCompose} aria-label="สร้างโพสต์" className="btn-glow mx-2 -mt-5 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground">
        <Plus className="h-6 w-6" />
      </button>
      {link("/trending", Flame, "มาแรง")}
      {link(profileHref, User, "โปรไฟล์", pathname === profileHref)}
    </nav>
  );
}
