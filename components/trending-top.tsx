"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { Crown, Medal } from "lucide-react";
import type { PostView } from "@/lib/data";
import { setOpening } from "@/lib/client/opening-post";
import { cn } from "@/lib/utils";
import { TrendCardFace } from "@/components/trend-card";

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

const METALS = [{ metal: "gold", Icon: Crown }, { metal: "silver", Icon: Medal }, { metal: "bronze", Icon: Medal }];

/** การ์ดอันดับ 1-3 (index 0-2): ขนาดเท่าการ์ดอันดับอื่นในตาราง เด่นด้วยกรอบโลหะที่มีแสงวิ่งรอบ ป้ายอันดับ และแสงเรือง */
export function MetalCard({ post: p, index }: { post: PostView; index: number }) {
  const { metal, Icon } = METALS[index];
  return (
    <Link href={`/post/${p.id}`} onClick={() => setOpening(p)} data-metal={metal} className="metal-place group">
      {index === 0 && (
        <span aria-hidden className="metal-aura">
          {SPARKS.map(([x, delay, time, rest]) => <i key={x} style={{ left: `${x}%`, animationDelay: `${delay}s`, animationDuration: `${time}s`, "--rest": `${rest}%` } as CSSProperties} />)}
        </span>
      )}
      <span className="sr-only">มาแรงอันดับ {index + 1}</span>
      <span className="metal-card">
        <span aria-hidden className="metal-orbit" />
        <span className="metal-inner">
          <TrendCardFace
            post={p}
            priority
            rank={
              <>
                <span aria-hidden className="metal-shine" />
                <span aria-hidden className="metal-chip"><Icon className="h-4 w-4" />#{index + 1}</span>
              </>
            }
          />
        </span>
      </span>
    </Link>
  );
}
