"use client";

import Link from "next/link";
import { Copy, Crown, Flame, Medal, Plus, Star, type LucideIcon } from "lucide-react";
import type { PostView } from "@/lib/data";
import { PROFESSIONS } from "@/lib/professions";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { PostCover } from "@/components/post-cover";
import { ProfessionIcon } from "@/components/profession-icon";
import { TYPE_META } from "@/components/type-meta";

const TABS: [string, string][] = [
  ["trending", "มาแรง"],
  ["new", "ใหม่ล่าสุด"],
  ["rating", "คะแนนสูงสุด"],
];

/** สไตล์อันดับ 1-3 (ทอง / เงิน / ทองแดง) — ใช้สีทึบและเงาธรรมดา ไม่ใช้ filter/backdrop เพื่อให้ Safari บน iPhone วาดได้ครบ */
const PODIUM: { label: string; Icon: LucideIcon; badge: string; frame: string; heat: string }[] = [
  {
    label: "มาแรงอันดับ 1",
    Icon: Crown,
    badge: "bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-amber-950",
    frame: "ring-2 ring-amber-400 shadow-[0_0_0_4px_rgba(251,191,36,.18),0_24px_48px_-20px_rgba(245,158,11,.75)]",
    heat: "from-amber-500/35",
  },
  {
    label: "มาแรงอันดับ 2",
    Icon: Medal,
    badge: "bg-gradient-to-br from-white via-slate-200 to-slate-400 text-slate-900",
    frame: "ring-2 ring-slate-300 shadow-[0_0_0_4px_rgba(203,213,225,.18),0_22px_44px_-22px_rgba(100,116,139,.7)]",
    heat: "from-slate-300/25",
  },
  {
    label: "มาแรงอันดับ 3",
    Icon: Medal,
    badge: "bg-gradient-to-br from-orange-200 via-orange-400 to-amber-700 text-orange-950",
    frame: "ring-2 ring-orange-400 shadow-[0_0_0_4px_rgba(251,146,60,.16),0_22px_44px_-22px_rgba(194,65,12,.7)]",
    heat: "from-orange-500/30",
  },
];

/** หน้า Trending แบบตารางภาพ: การ์ดใหญ่มีป้ายชื่อบนภาพ + อันดับ (แรงบันดาลใจจากแกลเลอรีเทมเพลต) */
export function TrendingGrid({ items, sort }: { items: PostView[]; sort: string }) {
  const { openCompose, setProfession } = useApp();
  return (
    <div>
      <div className="mb-5 text-center">
        <h1 className="flex items-center justify-center gap-2 font-display text-[clamp(28px,4.5vw,42px)] font-bold tracking-tight">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white shadow-[0_10px_24px_-10px_rgba(249,115,22,.8)]">
            <Flame className="h-6 w-6 animate-flicker" />
          </span>
          วันนี้ใช้ Prompt อะไรดี?
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">คำนวณจากการคัดลอก บันทึก และให้คะแนนในช่วง 14 วัน — ของใหม่มีน้ำหนักมากกว่า</p>
      </div>

      <nav aria-label="มุมมอง" className="mb-5 flex justify-center">
        <div className="glass inline-flex rounded-full p-1">
          {TABS.map(([k, l]) => (
            <Link
              key={k}
              href={k === "trending" ? "/trending" : `/trending?sort=${k}`}
              aria-current={sort === k ? "page" : undefined}
              className={cn("rounded-full px-4 py-1.5 text-sm font-semibold transition-colors", sort === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            >
              {l}
            </Link>
          ))}
        </div>
      </nav>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={openCompose}
          className="group flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border bg-card/60 p-4 text-center transition-colors hover:border-primary/60 hover:bg-primary/5"
        >
          <span className="grid h-14 w-14 place-items-center rounded-full bg-secondary transition-transform group-hover:scale-110"><Plus className="h-7 w-7 text-muted-foreground" /></span>
          <span className="text-sm font-semibold text-muted-foreground">แบ่งปัน Prompt ของคุณ</span>
        </button>
        {items.map((p, i) => {
          const meta = TYPE_META[p.type];
          const hot = sort === "trending";
          const podium = hot && i < 3 ? PODIUM[i] : null;
          return (
            <Link
              key={p.id}
              href={`/post/${p.id}`}
              className={cn(
                "group relative overflow-hidden rounded-3xl bg-secondary transition-shadow",
                // อันดับ 1 การ์ดใหญ่: มือถือเต็มแถว, จอใหญ่กว้าง 2 ช่อง สูง 2 แถว
                hot && i === 0 ? "order-first col-span-2 aspect-[4/3] lg:row-span-2 lg:aspect-auto" : "aspect-[4/5]",
                podium ? podium.frame : "ring-1 ring-border/50 hover:shadow-[0_18px_40px_-18px_hsl(var(--primary)/0.55)]",
              )}
            >
              <PostCover post={p} tall={!(hot && i === 0)} className="transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              {podium && <div className={cn("pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b to-transparent", podium.heat)} />}
              {podium ? (
                <span className={cn("absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 font-display text-[13px] font-bold shadow-lg", podium.badge)}>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/45"><podium.Icon className="h-4 w-4" /></span>
                  #{i + 1}
                  <Flame className={cn("h-3.5 w-3.5", i === 0 && "animate-flicker")} aria-hidden />
                  <span className="sr-only">{podium.label}</span>
                </span>
              ) : (
                hot && <span className="absolute left-3 top-3 grid h-7 min-w-7 place-items-center rounded-full bg-black/60 px-1.5 font-display text-[12px] font-bold text-white">#{i + 1}</span>
              )}
              <span className={cn("absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-bold text-white")}>
                <meta.Icon className="h-3 w-3" /> {meta.label}
              </span>
              <div className={cn("absolute inset-x-0 bottom-0 text-white", hot && i === 0 ? "p-4 sm:p-5" : "p-3.5")}>
                {podium && (
                  <p className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                    <Flame className="h-3 w-3" /> {podium.label}
                  </p>
                )}
                <p className={cn("line-clamp-2 font-bold leading-snug drop-shadow", hot && i === 0 ? "text-[19px] sm:text-[22px]" : "text-[15px]")}>{p.title}</p>
                <p className="mt-1.5 flex items-center gap-3 text-[11.5px] text-white/75">
                  <span className="inline-flex items-center gap-1"><Copy className="h-3 w-3" /> {p.copies.toLocaleString()}</span>
                  {p.votes > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-current text-yellow-300" /> {p.rating.toFixed(1)}</span>}
                  <span className="truncate">{p.ai}</span>
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      <section className="mt-10" aria-labelledby="tp-prof">
        <h2 id="tp-prof" className="mb-1 font-display text-xl font-bold">สำรวจตามอาชีพ</h2>
        <p className="mb-4 text-sm text-muted-foreground">เลือกอาชีพเพื่อดู Prompt ที่คัดมาสำหรับงานนั้นโดยเฉพาะ</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {PROFESSIONS.map((p) => (
            <Link key={p.id} href="/#feed" onClick={() => setProfession(p.id)} className="glass flex flex-col items-center gap-2 rounded-2xl p-3 text-center transition-transform hover:-translate-y-0.5">
              <ProfessionIcon p={p} size={48} />
              <span className="text-[12.5px] font-semibold leading-tight">{p.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
