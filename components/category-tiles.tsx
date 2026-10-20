"use client";

import { BookOpen, Briefcase, Clapperboard, Code2, Image as ImageIcon, Languages, LayoutGrid, Megaphone, TrendingUp, type LucideIcon } from "lucide-react";
import { CATEGORIES } from "@/lib/data";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Carousel } from "@/components/ui/carousel";

const CAT_ICON: Record<string, LucideIcon> = {
  "งาน/เอกสาร": Briefcase,
  การตลาด: Megaphone,
  เขียนโค้ด: Code2,
  รูปภาพ: ImageIcon,
  การเรียน: BookOpen,
  แปลภาษา: Languages,
  "วิดีโอ/คอนเทนต์": Clapperboard,
  ธุรกิจ: TrendingUp,
};

/** ชิปเลือกหมวดหมู่การใช้งาน (เลื่อนแนวนอนได้) */
export function CategoryTiles() {
  const { cat, setCat } = useApp();
  const chip = "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors";
  return (
    <Carousel label="หมวดหมู่การใช้งาน" arrows={false} className="mb-4" rowClassName="gap-2 py-0.5">
      <button type="button" onClick={() => setCat(null)} aria-pressed={!cat} className={cn(chip, !cat ? "border-primary bg-primary/12 text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
        <LayoutGrid className="h-4 w-4" /> ทุกหมวด
      </button>
      {CATEGORIES.map((c) => {
        const Icon = CAT_ICON[c] ?? LayoutGrid;
        const on = cat === c;
        return (
          <button key={c} type="button" onClick={() => setCat(on ? null : c)} aria-pressed={on} className={cn(chip, on ? "border-primary bg-primary/12 text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
            <Icon className="h-4 w-4" /> {c}
          </button>
        );
      })}
    </Carousel>
  );
}
