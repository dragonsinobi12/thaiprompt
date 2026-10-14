"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Bookmark, LogOut, User } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import { useApp } from "@/lib/store";

const PROVIDER_LABEL: Record<string, string> = {
  google: "Google",
  facebook: "Facebook",
  line: "LINE",
  demo: "เดโม",
};

export function UserMenu() {
  const { user, authLoading } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || "/";

  useEffect(() => {
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  if (authLoading) return <div className="h-9 w-9 animate-pulse rounded-full bg-secondary" />;
  if (!user)
    return (
      <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
        เข้าสู่ระบบ
      </Link>
    );

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-label="เมนูบัญชี" aria-expanded={open} className="rounded-full ring-offset-2 ring-offset-background hover:ring-2 hover:ring-primary/60">
        <Avatar name={user.name} src={user.image} />
      </button>
      {open && (
        <div className="glass absolute right-0 top-full z-[70] mt-2 w-60 rounded-2xl bg-popover/95 p-2">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email || "—"}</p>
            <p className="mt-1 text-[11px] text-primary">เข้าสู่ระบบด้วย {PROVIDER_LABEL[user.provider] ?? user.provider}</p>
          </div>
          <div className="my-1 h-px bg-border" />
          <Link onClick={() => setOpen(false)} href="/profile" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-secondary">
            <User className="h-4 w-4" /> โปรไฟล์
          </Link>
          <Link onClick={() => setOpen(false)} href="/saved" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-secondary">
            <Bookmark className="h-4 w-4" /> บันทึกไว้
          </Link>
          <button onClick={() => signOut({ callbackUrl: "/" })} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-secondary">
            <LogOut className="h-4 w-4" /> ออกจากระบบ
          </button>
        </div>
      )}
    </div>
  );
}
