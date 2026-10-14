"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bookmark,
  Flame,
  Home,
  PenLine,
  Plus,
  Target,
  User,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { TRENDING } from "@/lib/data";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

/** แถบเมนูด้านซ้าย (เดสก์ท็อป) — แสดงแบบขยายเต็มตลอด ไม่มีปุ่มย่อ */
export function Sidebar() {
  const { posts, solved, setQuery, openCompose } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [trendOpen, setTrendOpen] = useState(false);
  const bm = posts.filter((p) => p.bookmarked).length;

  const Item = ({
    icon: Icon,
    label,
    href,
    onClick,
    count,
    active,
  }: {
    icon: LucideIcon;
    label: string;
    href?: string;
    onClick?: () => void;
    count?: number;
    active?: boolean;
  }) => {
    const cls = cn(
      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
      active ? "bg-primary/12 text-primary ring-1 ring-primary/25" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
    );
    const inner = (
      <>
        <Icon className="h-[18px] w-[18px] shrink-0" />
        <span className="truncate">{label}</span>
        {!!count && <span className="ml-auto rounded-full bg-primary/15 px-2 text-[11px] font-bold text-primary">{count}</span>}
      </>
    );
    return href ? (
      <Link href={href} title={label} className={cls}>{inner}</Link>
    ) : (
      <button onClick={onClick} title={label} className={cls}>{inner}</button>
    );
  };

  return (
    <aside className="sticky top-[74px] hidden self-start md:block">
      <nav aria-label="เมนูหลัก" className="glass flex w-60 flex-col gap-1 rounded-2xl p-2">
        <Item icon={Home} label="หน้าแรก" href="/" active={pathname === "/"} />
        <Item
          icon={Flame}
          label="ค้นหายอดนิยม"
          active={trendOpen}
          onClick={() => setTrendOpen((v) => !v)}
        />
        {trendOpen && (
          <div className="px-1 pb-2">
            <p className="px-2 pb-1 text-[11.5px] font-semibold text-muted-foreground">กดเพื่อค้นหาด้วยคำนี้</p>
            {TRENDING.map((t) => (
              <button
                key={t.q}
                onClick={() => {
                  setQuery(t.q);
                  router.push("/");
                }}
                className="flex w-full flex-col rounded-lg px-2 py-1.5 text-left text-[13.5px] hover:bg-secondary"
              >
                {t.q}
                <span className="text-[11.5px] text-muted-foreground">{t.n} ครั้ง</span>
              </button>
            ))}
          </div>
        )}
        <Item icon={Target} label="โหมดฝึกซ้อม" href="/practice" active={pathname === "/practice"} />
        {pathname === "/practice" && (
          <div className="px-3 pb-2">
            <div className="font-display text-2xl font-bold text-primary">{solved}</div>
            <div className="mb-1.5 text-xs text-muted-foreground">โจทย์ที่ทำครบทุกองค์ประกอบ</div>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
              <i className="block h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${Math.min(100, solved * 25)}%` }} />
            </div>
          </div>
        )}
        <Item icon={User} label="โปรไฟล์" href="/profile" active={pathname === "/profile"} />
        <Item icon={Bookmark} label="บันทึก" href="/saved" count={bm} active={pathname === "/saved"} />
        <div className="mx-1 my-1 h-px bg-border" />
        <Item icon={PenLine} label="สร้างโพสต์" onClick={openCompose} />
      </nav>
    </aside>
  );
}

/** แถบเมนูล่าง (มือถือ) */
export function BottomNav() {
  const pathname = usePathname();
  const { openCompose } = useApp();
  const link = (href: string, Icon: LucideIcon, label: string) => (
    <Link
      href={href}
      className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", pathname === href ? "text-primary" : "text-muted-foreground")}
    >
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
  return (
    <nav aria-label="เมนูหลัก" className="fixed inset-x-0 bottom-0 z-50 flex items-end border-t border-border bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      {link("/", Home, "หน้าแรก")}
      {link("/practice", Target, "ฝึกซ้อม")}
      <button onClick={openCompose} aria-label="สร้างโพสต์" className="-mt-5 mx-2 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground btn-glow">
        <Plus className="h-6 w-6" />
      </button>
      {link("/saved", Bookmark, "บันทึก")}
      {link("/profile", User, "โปรไฟล์")}
    </nav>
  );
}