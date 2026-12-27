"use client";

import Link from "next/link";
import { Clock, Flame, Star, type LucideIcon } from "lucide-react";
import type { PostView } from "@/lib/data";
import { PROFESSIONS } from "@/lib/professions";
import { setOpening } from "@/lib/client/opening-post";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ProfessionIcon } from "@/components/profession-icon";
import { TrendCardFace } from "@/components/trend-card";
import { LiveFlame, MetalCard } from "@/components/trending-top";

const TABS: [string, string, LucideIcon][] = [
  ["trending", "มาแรง", Flame],
  ["new", "ใหม่ล่าสุด", Clock],
  ["rating", "คะแนนสูงสุด", Star],
];

/** หน้ามาแรง: ตารางภาพขนาดเท่ากันทุกใบ แถวละ 4 (มือถือแถวละ 2) 3 อันดับแรกมีกรอบโลหะ */
export function TrendingGrid({ items, sort, visualFirst }: { items: PostView[]; sort: string; visualFirst?: boolean }) {
  const { setProfession } = useApp();
  const hot = sort === "trending";
  return (
    <div>
      <div className="mb-4 text-center">
        <h1 className="inline-flex items-center justify-center gap-2.5 font-display text-[clamp(25px,4vw,44px)] font-bold leading-[1.3] tracking-tight sm:gap-3.5">
          <LiveFlame className="h-[1.25em] w-[.95em] shrink-0" />
          <span>วันนี้ใช้ <span className="ember-text">Prompt</span> อะไรดี?</span>
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{visualFirst
            ? "ช่วงเปิดตัว จัดโพสต์ภาพขึ้นก่อน แล้วเรียงตามการคัดลอก บันทึก และคะแนนใน 14 วัน"
            : "เรียงจากการคัดลอก บันทึก และให้คะแนนใน 14 วันล่าสุด โดยครั้งที่ใหม่กว่ามีน้ำหนักมากกว่า"}</p>
      </div>

      <nav aria-label="มุมมอง" className="mb-5 flex justify-center">
        <div className="glass inline-flex rounded-full p-1">
          {TABS.map(([k, l, Icon]) => (
            <Link
              key={k}
              href={k === "trending" ? "/trending" : `/trending?sort=${k}`}
              aria-current={sort === k ? "page" : undefined}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors sm:px-4", sort === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            >
              <Icon aria-hidden className={cn("h-4 w-4", sort === k && k === "trending" && "fill-current text-orange-500 dark:text-orange-600")} /> {l}
            </Link>
          ))}
        </div>
      </nav>

      <div className="relative isolate grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {items.map((p, i) =>
          hot && i < 3 ? <MetalCard key={p.id} post={p} index={i} /> : (
            <Link
              key={p.id}
              href={`/post/${p.id}`}
              onClick={() => setOpening(p)}
              className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-secondary ring-1 ring-border/50 transition-shadow hover:shadow-[0_18px_40px_-18px_hsl(var(--primary)/0.55)]"
            >
              <TrendCardFace
                post={p}
                priority={i < 4}
                rank={hot && <span className="absolute left-3 top-3 grid h-7 min-w-7 place-items-center rounded-full bg-black/60 px-1.5 font-display text-[12px] font-bold text-white">#{i + 1}</span>}
              />
            </Link>
          ),
        )}
      </div>

      <section className="mt-10" aria-labelledby="tp-prof">
        <h2 id="tp-prof" className="mb-1 font-display text-xl font-bold">สำรวจตามอาชีพ</h2>
        <p className="mb-4 text-[15px] text-muted-foreground">เลือกอาชีพ แล้วดู Prompt ที่เข้ากับงานนั้น</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {PROFESSIONS.map((p) => (
            <Link key={p.id} href="/#feed" onClick={() => setProfession(p.id)} className="glass flex flex-col items-center gap-2 rounded-2xl p-3 text-center transition-transform hover:-translate-y-0.5">
              <ProfessionIcon p={p} size={48} />
              <span className="text-[13px] font-semibold leading-tight">{p.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
