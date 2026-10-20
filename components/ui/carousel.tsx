"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * แถวเลื่อนแนวนอนที่ใช้ได้ทุกอุปกรณ์
 * - มือถือ/ทัชแพด: ปัดได้ตามธรรมชาติ + snap ทีละการ์ด
 * - เมาส์: ลากเพื่อเลื่อน, ล้อเมาส์หมุนขึ้นลง = เลื่อนซ้ายขวา, ปุ่มลูกศรซ้าย/ขวา
 * - คีย์บอร์ด: ลูกศรซ้าย/ขวาเมื่อโฟกัสอยู่ในแถว
 */
export function Carousel({
  children,
  className,
  rowClassName,
  label,
  arrows = true,
  dots = false,
}: {
  children: ReactNode;
  className?: string;
  rowClassName?: string;
  label: string;
  arrows?: boolean;
  dots?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false, page: 0, pages: 1 });
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pages = Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth));
    setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2, page: Math.round((el.scrollLeft / Math.max(1, max)) * (pages - 1)), pages });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    const onWheel = (e: WheelEvent) => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = el.scrollLeft >= max - 1 && e.deltaY > 0;
      if (atStart || atEnd) return; // สุดขอบแล้ว ปล่อยให้หน้าเลื่อนต่อ
      e.preventDefault();
      el.scrollBy({ left: e.deltaY * (e.deltaMode === 1 ? 32 : 1), behavior: "auto" });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", onWheel);
    };
  }, [update]);

  const by = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        role="group"
        aria-label={label}
        tabIndex={0}
        onScroll={update}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") by(1);
          if (e.key === "ArrowLeft") by(-1);
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          drag.current = { down: true, x: e.clientX, left: ref.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.down || !ref.current) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 5) {
            d.moved = true;
            ref.current.style.scrollSnapType = "none";
          }
          ref.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => {
          drag.current.down = false;
          if (ref.current) ref.current.style.scrollSnapType = "";
        }}
        onPointerLeave={() => {
          drag.current.down = false;
          if (ref.current) ref.current.style.scrollSnapType = "";
        }}
        onClickCapture={(e) => {
          // ลากแล้วปล่อย ไม่นับเป็นการคลิกการ์ด
          if (drag.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = false;
          }
        }}
        className={cn("no-scrollbar snap-row flex select-none gap-3 overflow-x-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-2xl", rowClassName)}
      >
        {children}
      </div>
      {arrows && (
        <>
          <button
            type="button"
            aria-label="เลื่อนไปทางซ้าย"
            onClick={() => by(-1)}
            className={cn("glass absolute -left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-card/90 transition-opacity md:grid", edge.start && "pointer-events-none opacity-0")}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="เลื่อนไปทางขวา"
            onClick={() => by(1)}
            className={cn("glass absolute -right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-card/90 transition-opacity md:grid", edge.end && "pointer-events-none opacity-0")}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
      {dots && edge.pages > 1 && (
        <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
          {Array.from({ length: edge.pages }).map((_, i) => (
            <span key={i} className={cn("h-1.5 rounded-full transition-all", i === edge.page ? "w-5 bg-primary" : "w-1.5 bg-border")} />
          ))}
        </div>
      )}
    </div>
  );
}
