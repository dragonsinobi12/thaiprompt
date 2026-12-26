"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Bookmark, Gift, LogOut, Settings, Shield, User } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import { levelFor } from "@/lib/rewards";
import { useApp } from "@/lib/store";

const PROVIDER_LABEL: Record<string, string> = { google: "Google", facebook: "Facebook", line: "LINE", demo: "บัญชีทดสอบ" };

export function UserMenu() {
  const { user, me, authLoading } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || "/";

  useEffect(() => {
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("mousedown", h);
      document.removeEventListener("keydown", k);
    };
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  if (authLoading) return <div className="h-9 w-9 animate-pulse rounded-full bg-secondary" />;
  if (!user)
    return (
      <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
        เข้าสู่ระบบ
      </Link>
    );

  const lvl = levelFor(me?.xp ?? 0);
  const item = "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-secondary";
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-label="เมนูบัญชี" aria-expanded={open} aria-haspopup="menu" className="relative grid rounded-full ring-offset-2 ring-offset-background hover:ring-2 hover:ring-primary/60">
        <Avatar name={user.name} src={user.image} frame={me?.frame} emblem={false} />
        <span className="absolute -bottom-1 -right-1 rounded-full border-2 border-background bg-primary px-1 text-[10px] font-bold leading-tight text-primary-foreground">{lvl.level}</span>
      </button>
      {open && (
        <div role="menu" className="panel absolute right-0 top-full z-[70] mt-2 w-64 rounded-2xl p-2">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">@{user.handle} ({PROVIDER_LABEL[user.provider] ?? user.provider})</p>
            <p className="mt-2 flex items-baseline justify-between text-[12.5px]">
              <b className="font-semibold text-primary">Lv.{lvl.level} {lvl.name}</b>
              <span className="text-muted-foreground">{me?.xp ?? 0} XP</span>
            </p>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
              <i className="block h-full rounded-full bg-primary" style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
            </div>
            {lvl.next && <p className="mt-1 text-[13px] text-muted-foreground">อีก {lvl.toNext} XP ถึง Lv.{lvl.next.level}</p>}
          </div>
          <div className="my-1 h-px bg-border" />
          <Link role="menuitem" href={`/u/${user.handle}`} className={item}><User className="h-4 w-4" /> โปรไฟล์ของฉัน</Link>
          <Link role="menuitem" href="/saved" className={item}><Bookmark className="h-4 w-4" /> บันทึกไว้</Link>
          <Link role="menuitem" href="/rewards" className={item}><Gift className="h-4 w-4" /> รางวัล & อันดับ</Link>
          <Link role="menuitem" href="/settings" className={item}><Settings className="h-4 w-4" /> ตั้งค่าบัญชี</Link>
          {me?.isAdmin && <Link role="menuitem" href="/admin" className={item}><Shield className="h-4 w-4" /> หน้าผู้ดูแล</Link>}
          <button role="menuitem" onClick={() => signOut({ callbackUrl: "/" })} className={`${item} w-full text-destructive`}>
            <LogOut className="h-4 w-4" /> ออกจากระบบ
          </button>
        </div>
      )}
    </div>
  );
}
