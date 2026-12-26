"use client";

import Link from "next/link";
import { Copy, Crown, Flame, Medal, Star, type LucideIcon } from "lucide-react";
import type { PostView } from "@/lib/data";
import { PROFESSIONS } from "@/lib/professions";
import { setOpening } from "@/lib/client/opening-post";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { ProfessionIcon } from "@/components/profession-icon";
import { DEMO_HINT } from "@/components/demo-badge";
import { TitleText } from "@/components/title-text";
import { TYPE_META } from "@/components/type-meta";

const TABS: [string, string][] = [
  ["trending", "มาแรง"],
  ["new", "ใหม่ล่าสุด"],
  ["rating", "คะแนนสูงสุด"],
];

/** สไตล์อันดับ 1-3 (ทอง / เงิน / ทองแดง) — ใช้สีทึบและเงาธรรมดา ไม่ใช้ filter/backdrop เพื่อให้ Safari บน iPhone วาดได้ครบ */
const PODIUM: { label: string; Icon: LucideIcon; badge: string; frame: string }[] = [
  {
    label: "มาแรงอันดับ 1",
    Icon: Crown,
    badge: "bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-amber-950",
    frame: "ring-2 ring-amber-400 shadow-[0_0_0_4px_rgba(251,191,36,.18),0_24px_48px_-20px_rgba(245,158,11,.75)]",
  },
  {
    label: "มาแรงอันดับ 2",
    Icon: Medal,
    badge: "bg-gradient-to-br from-white via-slate-200 to-slate-400 text-slate-900",
    frame: "ring-2 ring-slate-300 shadow-[0_0_0_4px_rgba(203,213,225,.18),0_22px_44px_-22px_rgba(100,116,139,.7)]",
  },
  {
    label: "มาแรงอันดับ 3",
    Icon: Medal,
    badge: "bg-gradient-to-br from-orange-200 via-orange-400 to-amber-700 text-orange-950",
    frame: "ring-2 ring-orange-400 shadow-[0_0_0_4px_rgba(251,146,60,.16),0_22px_44px_-22px_rgba(194,65,12,.7)]",
  },
];

/** หน้า Trending แบบตารางภาพ: ทุกการ์ดขนาดเท่ากัน แถวละ 4 (มือถือแถวละ 2) อันดับ 1-3 เด่นด้วยกรอบสี */
export function TrendingGrid({ items, sort, visualFirst }: { items: PostView[]; sort: string; visualFirst?: boolean }) {
  const { setProfession } = useApp();
  return (
    <div>
      <div className="mb-5 text-center">
        <h1 className="font-display text-[clamp(28px,4vw,40px)] font-bold tracking-tight">วันนี้ใช้ Prompt อะไรดี?</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{visualFirst
            ? "ช่วงเปิดตัว จัดโพสต์ภาพขึ้นก่อน แล้วเรียงตามการคัดลอก บันทึก และคะแนนใน 14 วัน"
            : "เรียงจากการคัดลอก บันทึก และให้คะแนนใน 14 วันล่าสุด โดยครั้งที่ใหม่กว่ามีน้ำหนักมากกว่า"}</p>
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
        {items.map((p, i) => {
          const meta = TYPE_META[p.type];
          const hot = sort === "trending";
          const podium = hot && i < 3 ? PODIUM[i] : null;
          return (
            <Link
              key={p.id}
              href={`/post/${p.id}`}
              onClick={() => setOpening(p)}
              className={cn(
                "group relative aspect-[4/5] overflow-hidden rounded-3xl bg-secondary transition-shadow",
                podium ? podium.frame : "ring-1 ring-border/50 hover:shadow-[0_18px_40px_-18px_hsl(var(--primary)/0.55)]",
              )}
            >
              <PostMorph id={p.id} from="post">
                <span className="absolute inset-0 block overflow-hidden">
                  <PostCover post={p} tall priority={i < 4} className="transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                </span>
              </PostMorph>
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 via-35% to-transparent to-75%" />
              {podium ? (
                <span className={cn("absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 font-display text-[13px] font-bold shadow-lg", podium.badge)}>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/45"><podium.Icon className="h-4 w-4" /></span>
                  #{i + 1}
                </span>
              ) : (
                hot && <span className="absolute left-3 top-3 grid h-7 min-w-7 place-items-center rounded-full bg-black/60 px-1.5 font-display text-[12px] font-bold text-white">#{i + 1}</span>
              )}
              <span className="absolute right-3 top-3 flex flex-col items-end gap-1 text-[12px] font-semibold text-white">
                {/* ส่วนใหญ่เป็น Prompt จึงติดป้ายเฉพาะชนิดอื่น */}
                {p.type !== "prompt" && <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5"><meta.Icon className="hidden h-3 w-3 sm:block" /> {meta.label}</span>}
                {p.author.demo && <span className="rounded-full border border-dashed border-white/60 bg-black/65 px-2 py-px" title={DEMO_HINT}>จำลอง</span>}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                {podium && (
                  <p className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[12px] font-semibold text-amber-200">
                    <Flame className="h-3 w-3" /> {podium.label}
                  </p>
                )}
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
