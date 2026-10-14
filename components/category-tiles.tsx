"use client";

import { useEffect, useRef } from "react";
import { LayoutGrid } from "lucide-react";
import { CATEGORIES } from "@/lib/data";
import { CATEGORY_IMAGES } from "@/lib/images";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { SmartImage } from "@/components/smart-image";

/** แผ่นเลือกหมวดหมู่แบบมีรูป
 *  - ล้อเมาส์ (หมุนขึ้น/ลง) บนแถบนี้ = เลื่อนซ้าย-ขวาแบบนุ่มนวล และไม่เลื่อนทั้งหน้าไปพร้อมกัน
 *  - นิ้ว/ทัชแพดลากบนแถบนี้ = เลื่อนเฉพาะแนวนอน (touch-pan-x + overscroll-x-contain) */
export function CategoryTiles() {
  const { cat, setCat } = useApp();
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;

    let target = el.scrollLeft;
    let raf = 0;
    const EASE = 0.18; // ยิ่งมากยิ่งไว (0–1)

    const tick = () => {
      const diff = target - el.scrollLeft;
      if (Math.abs(diff) < 0.5) {
        el.scrollLeft = target;
        raf = 0;
        return;
      }
      el.scrollLeft += diff * EASE;
      raf = requestAnimationFrame(tick);
    };

    const onWheel = (e: WheelEvent) => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return; // ไม่มีอะไรให้เลื่อน (จอกว้างพอ) ปล่อยให้หน้าเลื่อนตามปกติ
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // ล้อ/ทัชแพดแนวนอน เบราว์เซอร์เลื่อนเองอยู่แล้ว
      e.preventDefault(); // เมาส์อยู่บนแถบนี้ = ไม่เลื่อนทั้งหน้า
      if (!raf) target = el.scrollLeft;
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientWidth : 1;
      target = Math.max(0, Math.min(max, target + e.deltaY * unit));
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // ถ้าผู้ใช้ลาก/ปัดเอง ให้ค่าปลายทางตามตำแหน่งจริง เพื่อไม่ให้กระตุกกลับ
    const onScroll = () => {
      if (!raf) target = el.scrollLeft;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const base = "relative h-[76px] w-[132px] shrink-0 overflow-hidden rounded-2xl border text-left transition-all";
  return (
    <div
      ref={rowRef}
      className="no-scrollbar -mx-4 mb-4 flex touch-pan-x gap-2.5 overflow-x-auto overscroll-x-contain px-4 pb-1"
      role="group"
      aria-label="หมวดหมู่"
    >
      <button
        onClick={() => setCat(null)}
        aria-pressed={!cat}
        className={cn(base, "grid place-items-center bg-gradient-to-br from-primary/25 to-accent/25", !cat ? "border-primary ring-2 ring-primary/40" : "border-border opacity-80 hover:opacity-100")}
      >
        <span className="flex items-center gap-1.5 text-sm font-bold"><LayoutGrid className="h-4 w-4" /> ทุกหมวด</span>
      </button>
      {CATEGORIES.map((c) => (
        <button
          key={c}
          onClick={() => setCat(cat === c ? null : c)}
          aria-pressed={cat === c}
          className={cn(base, cat === c ? "border-primary ring-2 ring-primary/40" : "border-border opacity-85 hover:opacity-100")}
        >
          <SmartImage src={CATEGORY_IMAGES[c]} alt="" sizes="132px" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
          <span className="absolute bottom-1.5 left-2.5 text-[13px] font-bold text-white drop-shadow">{c}</span>
        </button>
      ))}
    </div>
  );
}