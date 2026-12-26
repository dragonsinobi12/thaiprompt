"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { Copy, Crown, Medal, Star, type LucideIcon } from "lucide-react";
import type { PostView } from "@/lib/data";
import { setOpening } from "@/lib/client/opening-post";
import { hasTextSpace } from "@/lib/post-image";
import { cn } from "@/lib/utils";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { DEMO_HINT } from "@/components/demo-badge";
import { TitleText } from "@/components/title-text";
import { TYPE_META } from "@/components/type-meta";

const FLAME = "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z";

/** เปลวไฟสองชั้นที่ไหวเบา ๆ อยู่กับที่ (ตกแต่งอย่างเดียว) */
export function LiveFlame({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("flame", className)}>
      <svg viewBox="4 2 16 21" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id="flame-out" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ffb21a" />
            <stop offset=".55" stopColor="#ff7a1a" />
            <stop offset="1" stopColor="#f0431f" />
          </linearGradient>
          <linearGradient id="flame-in" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#fff6cf" />
            <stop offset="1" stopColor="#ffc531" />
          </linearGradient>
        </defs>
        <path className="flame-out" d={FLAME} fill="url(#flame-out)" />
        <g transform="translate(6.1 10.6) scale(.5)"><path className="flame-in" d={FLAME} fill="url(#flame-in)" /></g>
      </svg>
    </span>
  );
}

/** ประกายไฟหลังการ์ดอันดับ 1: ตำแหน่ง (%), หน่วงเวลา, ระยะเวลา, ความสูงเมื่ออยู่กับที่ (ผู้ที่ลดการเคลื่อนไหว) */
const SPARKS = [[4, 0, 7, 62], [11, 3.2, 8.5, 91], [27, 1.4, 6.5, 97], [42, 4.6, 8, 96], [70, 2.2, 7.5, 95], [89, 5.4, 6.8, 84], [96, 0.9, 8.8, 54]];

const PLACES: { metal: string; Icon: LucideIcon; pos: string }[] = [
  { metal: "gold", Icon: Crown, pos: "col-span-2 md:col-span-1 md:col-start-2 md:row-start-1" },
  { metal: "silver", Icon: Medal, pos: "md:col-start-1 md:row-start-1" },
  { metal: "bronze", Icon: Medal, pos: "md:col-start-3 md:row-start-1" },
];

/** แท่นชูโรง 3 อันดับแรก: อันดับ 1 อยู่กลางและใหญ่ที่สุด (มือถือ: อันดับ 1 เต็มแถว อันดับ 2-3 อยู่คู่กันด้านล่าง) */
export function TrendingPodium({ items }: { items: PostView[] }) {
  return (
    <div className="podium">
      {items.map((p, i) => {
        const { metal, Icon, pos } = PLACES[i];
        const meta = TYPE_META[p.type];
        const first = i === 0;
        return (
          <Link key={p.id} href={`/post/${p.id}`} onClick={() => setOpening(p)} data-metal={metal} className={cn("podium-place group", pos)}>
            {first && (
              <span aria-hidden className="podium-aura">
                {SPARKS.map(([x, delay, time, rest]) => <i key={x} style={{ left: `${x}%`, animationDelay: `${delay}s`, animationDuration: `${time}s`, "--rest": `${rest}%` } as CSSProperties} />)}
              </span>
            )}
            <span className="podium-card">
              {first && <span aria-hidden className="podium-orbit" />}
              <span className="podium-medal"><Icon className={first ? "h-6 w-6" : "h-5 w-5"} /></span>
              <span className="podium-inner">
                <span className="podium-picture">
                  <PostMorph id={p.id} from="post">
                    <span className="absolute inset-0 block overflow-hidden">
                      {/* รูปที่เว้นแถบว่างทางซ้ายไว้ใส่ข้อความ: ขยายจากขอบขวาให้พ้นแถบ */}
                      <span className={cn("absolute inset-0 block", p.image && hasTextSpace(p.image) && "origin-right scale-150")}>
                        <PostCover post={p} priority className="transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
                      </span>
                    </span>
                  </PostMorph>
                  <span aria-hidden className="podium-shine" />
                  <span className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1 text-[12px] font-semibold text-white">
                    {p.type !== "prompt" && <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5"><meta.Icon className="hidden h-3 w-3 sm:block" /> {meta.label}</span>}
                    {p.author.demo && <span className="rounded-full border border-dashed border-white/60 bg-black/65 px-2 py-px" title={DEMO_HINT}>จำลอง</span>}
                  </span>
                </span>
                <span className="podium-caption">
                  <span className={cn("line-clamp-2 font-semibold leading-snug", first ? "text-[18px] lg:text-[20px]" : "text-[15px] lg:text-[16px]")}><TitleText>{p.title}</TitleText></span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted-foreground">
                    {p.type !== "extension" && <span className="inline-flex items-center gap-1"><Copy className="h-3.5 w-3.5" /> {p.copies.toLocaleString()}</span>}
                    {p.votes > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current text-gold" /> {p.rating.toFixed(1)}</span>}
                    <span className="max-w-full truncate">{p.ai}</span>
                  </span>
                </span>
              </span>
            </span>
            <span className="podium-step"><span>มาแรงอันดับ <b>{i + 1}</b></span></span>
          </Link>
        );
      })}
    </div>
  );
}
