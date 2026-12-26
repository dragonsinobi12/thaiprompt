"use client";

import Link from "next/link";
import { ChevronDown, Clock, Copy, Flame, Star, type LucideIcon } from "lucide-react";
import type { PostView } from "@/lib/data";
import { PROFESSIONS } from "@/lib/professions";
import { setOpening } from "@/lib/client/opening-post";
import { useApp } from "@/lib/store";
import { isTextResult } from "@/lib/post-image";
import { cn } from "@/lib/utils";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { ProfessionIcon } from "@/components/profession-icon";
import { DEMO_HINT } from "@/components/demo-badge";
import { TitleText } from "@/components/title-text";
import { TYPE_META } from "@/components/type-meta";
import { LiveFlame, TrendingPodium } from "@/components/trending-podium";

const TABS: [string, string, LucideIcon][] = [
  ["trending", "มาแรง", Flame],
  ["new", "ใหม่ล่าสุด", Clock],
  ["rating", "คะแนนสูงสุด", Star],
];

/** หน้ามาแรง: 3 อันดับแรกอยู่บนแท่นชูโรง ที่เหลือเป็นตารางภาพขนาดเท่ากัน แถวละ 4 (มือถือแถวละ 2) */
export function TrendingGrid({ items, sort, visualFirst }: { items: PostView[]; sort: string; visualFirst?: boolean }) {
  const { setProfession } = useApp();
  const hot = sort === "trending";
  const top = hot && items.length >= 3 ? 3 : 0;
  return (
    <div>
      <div className={top ? "trend-stage" : undefined}>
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

      {top > 0 && (
        <>
          <TrendingPodium items={items.slice(0, top)} />
          <a href="#more" aria-label="ดูอันดับอื่น" className="trend-more"><ChevronDown aria-hidden className="h-5 w-5" /></a>
        </>
      )}
      </div>

      <div id="more" className="grid scroll-mt-24 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {items.slice(top).map((p, n) => {
          const i = n + top;
          const meta = TYPE_META[p.type];
          return (
            <Link
              key={p.id}
              href={`/post/${p.id}`}
              onClick={() => setOpening(p)}
              className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-secondary ring-1 ring-border/50 transition-shadow hover:shadow-[0_18px_40px_-18px_hsl(var(--primary)/0.55)]"
            >
              <PostMorph id={p.id} from="post">
                <span className="absolute inset-0 block overflow-hidden">
                  <PostCover post={p} tall priority={!top && i < 4} className="transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                </span>
              </PostMorph>
              {/* รูปภาพ: เงาสั้นลงบนจอกว้างให้เห็นรูปชัด · รูปที่เป็นข้อความ: คงเงาเดิมไว้ ชื่อโพสต์จึงไม่ปนกับข้อความในรูป */}
              <div className={cn("absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 via-35% to-transparent to-75%", p.image && !isTextResult(p.image) && "lg:via-black/65 lg:via-28% lg:to-60%")} />
              {hot && <span className="absolute left-3 top-3 grid h-7 min-w-7 place-items-center rounded-full bg-black/60 px-1.5 font-display text-[12px] font-bold text-white">#{i + 1}</span>}
              <span className="absolute right-3 top-3 flex flex-col items-end gap-1 text-[12px] font-semibold text-white">
                {/* ส่วนใหญ่เป็น Prompt จึงติดป้ายเฉพาะชนิดอื่น */}
                {p.type !== "prompt" && <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5"><meta.Icon className="hidden h-3 w-3 sm:block" /> {meta.label}</span>}
                {p.author.demo && <span className="rounded-full border border-dashed border-white/60 bg-black/65 px-2 py-px" title={DEMO_HINT}>จำลอง</span>}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                <p className="line-clamp-2 text-[15.5px] font-semibold leading-snug drop-shadow"><TitleText>{p.title}</TitleText></p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-white/80 sm:gap-x-3">
                  {p.type !== "extension" && <span className="inline-flex items-center gap-1"><Copy className="h-3 w-3" /> {p.copies.toLocaleString()}</span>}
                  {p.votes > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-current text-yellow-300" /> {p.rating.toFixed(1)}</span>}
                  <span className="max-w-full truncate">{p.ai}</span>
                </p>
              </div>
            </Link>
          );
        })}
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
