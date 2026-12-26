"use client";

import {
  BookA, BookOpen, Bot, Braces, Brush, Bug, CalendarCheck, ChartLine, Clapperboard, ClipboardCheck, Code2, Coins, FileText,
  Film, Globe, GraduationCap, Handshake, Hash, Heart, Image as ImageIcon, Languages, Lightbulb, Mail, Megaphone, MessageCircle,
  MessageSquare, Mic, Palette, PencilLine, Play, Sparkles, Target, Terminal, TrendingUp, Wand2, type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { artFor, CATEGORY_IMAGES } from "@/lib/category-art";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  BookA, BookOpen, Bot, Braces, Brush, Bug, CalendarCheck, ChartLine, Clapperboard, ClipboardCheck, Code2, Coins, FileText,
  Film, Globe, GraduationCap, Handshake, Hash, Heart, Image: ImageIcon, Languages, Lightbulb, Mail, Megaphone, MessageCircle,
  MessageSquare, Mic, Palette, PencilLine, Play, Sparkles, Target, Terminal, TrendingUp, Wand2,
};

/** ไอคอนหลักของหมวด — ใช้ร่วมกับป้ายประเภทงานบนการ์ด (components/post-tags.tsx) */
export const categoryIcon = (cat: string) => ICONS[artFor(cat).main] ?? Sparkles;

/** ตำแหน่งไอคอนรองที่ลอยรอบภาพ (เปอร์เซ็นต์ของกรอบ) — สลับมุมตาม seed ให้แต่ละโพสต์ไม่ซ้ำกันเป๊ะ */
const SPOTS = [
  [{ l: 14, t: 18 }, { l: 76, t: 14 }, { l: 72, t: 66 }],
  [{ l: 12, t: 60 }, { l: 78, t: 20 }, { l: 20, t: 14 }],
  [{ l: 80, t: 58 }, { l: 10, t: 22 }, { l: 70, t: 12 }],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * ภาพประกอบประจำหมวด (ใช้เมื่อไม่มีรูปผลลัพธ์)
 * วาดด้วย CSS + ไอคอนเวกเตอร์ จึงคมชัดทุกขนาดและไม่ต้องโหลดไฟล์รูป
 */
export function CategoryArtwork({ cat, seed = "", className, compact, tall }: { cat: string; seed?: string; className?: string; compact?: boolean; tall?: boolean }) {
  const art = artFor(cat);
  const custom = CATEGORY_IMAGES[art.slug];
  const [failed, setFailed] = useState(false);
  const label = `ภาพประกอบหมวด ${cat}`;

  if (custom && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={custom} alt={label} loading="lazy" onError={() => setFailed(true)} className={cn("absolute inset-0 h-full w-full object-cover", className)} />;
  }

  const Main = ICONS[art.main] ?? Sparkles;
  const h = hash(seed + cat);
  const spots = SPOTS[h % SPOTS.length];
  const tilt = (h % 2 ? 1 : -1) * (4 + (h % 5));
  const angle = 115 + (h % 50);
  // การ์ดแนวตั้ง (Trending) มีชื่อทับครึ่งล่าง จึงยกภาพขึ้นด้านบน
  const cy = tall ? 36 : 50;
  const sy = (t: number) => (tall ? t * 0.62 + 4 : t);

  return (
    <div role="img" aria-label={label} className={cn("absolute inset-0 overflow-hidden", className)} style={{
        // ใช้ radial-gradient แทน filter: blur — Safari บน iPhone เรนเดอร์ blur ขนาดใหญ่ไม่ได้ (เกิดเป็นแผ่นสีขาว)
        backgroundImage: `radial-gradient(circle at 12% 0%, rgba(255,255,255,.32), transparent 55%), radial-gradient(circle at 100% 100%, rgba(0,0,0,.25), transparent 55%), linear-gradient(${angle}deg, ${art.hue[0]}, ${art.hue[1]})`,
      }}>
      {/* ลายจุด */}
      <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:16px_16px]" />

      {/* ไอคอนรองลอยรอบ ๆ */}
      {art.extras.map((name, i) => {
        const Icon = ICONS[name] ?? Sparkles;
        const s = spots[i];
        return (
          <span
            key={name}
            className="absolute grid place-items-center rounded-2xl border border-white/35 bg-white/20 text-white shadow-lg"
            style={{ left: `${s.l}%`, top: `${sy(s.t)}%`, width: tall ? "20%" : compact ? "15%" : "13%", aspectRatio: "1", transform: `rotate(${(i - 1) * 8}deg)` }}
          >
            <Icon className="h-1/2 w-1/2" strokeWidth={2} />
          </span>
        );
      })}

      {/* ไอคอนหลักกลางภาพ */}
      <div className={cn("absolute left-1/2 grid aspect-square max-w-[180px] place-items-center rounded-[28%] border border-white/50 bg-white/25 text-white shadow-[0_12px_24px_-10px_rgba(0,0,0,.35)]", tall ? "w-[44%]" : "w-[30%]")} style={{ top: `${cy}%`, transform: `translate(-50%,-50%) rotate(${tilt}deg)` }}>
        <span className="absolute inset-x-[12%] top-[6%] h-[34%] rounded-full" style={{ background: "radial-gradient(ellipse at center, rgba(255,255,255,.35), transparent 70%)" }} />
        <Main className="relative h-[48%] w-[48%]" strokeWidth={1.8} />
      </div>
    </div>
  );
}
