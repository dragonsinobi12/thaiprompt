"use client";

import Link from "next/link";
import { Copy, Flame, Plus, Star } from "lucide-react";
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

/** หน้า Trending แบบตารางภาพ: การ์ดใหญ่มีป้ายชื่อบนภาพ + อันดับ (แรงบันดาลใจจากแกลเลอรีเทมเพลต) */
export function TrendingGrid({ items, sort }: { items: PostView[]; sort: string }) {
  const { openCompose, setProfession } = useApp();
  return (
    <div>
      <div className="mb-5 text-center">
        <h1 className="flex items-center justify-center gap-2 font-display text-[clamp(28px,4.5vw,42px)] font-bold tracking-tight">
          <Flame className="h-8 w-8 text-primary" /> วันนี้ใช้ Prompt อะไรดี?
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
          return (
            <Link key={p.id} href={`/post/${p.id}`} className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-secondary ring-1 ring-border/50 transition-shadow hover:shadow-[0_18px_40px_-18px_hsl(var(--primary)/0.55)]">
              <PostCover post={p} tall className="transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              {sort === "trending" && i < 3 && (
                <span className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 font-display text-sm font-bold text-black shadow">#{i + 1}</span>
              )}
              <span className={cn("absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-bold text-white backdrop-blur")}>
                <meta.Icon className="h-3 w-3" /> {meta.label}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                <p className="line-clamp-2 text-[15px] font-bold leading-snug drop-shadow">{p.title}</p>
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
