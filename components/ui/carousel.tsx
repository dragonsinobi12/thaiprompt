"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * แถวเลื่อนแนวนอนที่ใช้ได้ทุกอุปกรณ์
 * - มือถือ/ทัชแพด: ปัดได้ตามธรรมชาติ + snap ทีละการ์ด
 * - เมาส์: ลากเพื่อเลื่อน, ล้อเมาส์หนึ่งขั้น = เลื่อนหนึ่งรายการเท่ากันทุกครั้ง, ปุ่มลูกศร
 * - คีย์บอร์ด: ลูกศรซ้าย/ขวา = เลื่อนหนึ่งรายการเมื่อโฟกัสอยู่ในแถว
 * - จอกว้าง: ปรับช่องไฟให้เห็นรายการเต็มใบเป็นจำนวนเต็มพอดี ทุกจุดที่หยุดจึงตรงขอบรายการ รวมถึงท้ายแถว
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
  const goal = useRef({ i: 0, at: 0 });

  /** เลื่อนไปทีละ n รายการ (นับต่อจากจุดหมายเดิมถ้ายังเลื่อนไม่เสร็จ หมุนเร็วจึงไม่ตกหล่น) */
  const step = useCallback((n: number) => {
    const el = ref.current;
    if (!el || !el.children.length) return;
    const items = [...el.children] as HTMLElement[];
    const pos = items.map((c) => c.offsetLeft - items[0].offsetLeft);
    const max = el.scrollWidth - el.clientWidth;
    const last = Math.max(0, pos.findIndex((x) => x >= max - 2));
    const now = performance.now();
    const nearest = pos.reduce((best, x, i) => (Math.abs(x - el.scrollLeft) < Math.abs(pos[best] - el.scrollLeft) ? i : best), 0);
    const from = now - goal.current.at < 600 ? goal.current.i : nearest;
    const i = Math.min(last, Math.max(0, from + n));
    goal.current = { i, at: now };
    el.scrollTo({ left: Math.min(max, pos[i]), behavior: "smooth" });
  }, []);

  const fit = useCallback(() => {
    const el = ref.current;
    const item = el?.children[0] as HTMLElement | undefined;
    if (!el || !item || dots) return;
    el.style.columnGap = "";
    if (!arrows || !window.matchMedia("(min-width: 768px)").matches) return;
    const css = getComputedStyle(el);
    const room = el.getBoundingClientRect().width - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const w = item.getBoundingClientRect().width;
    const gap = parseFloat(css.columnGap) || 0;
    const n = Math.floor((room + gap) / (w + gap));
    if (n > 1 && n < el.children.length) el.style.columnGap = `${(room - n * w) / (n - 1)}px`;
  }, [arrows, dots]);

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
    const layout = () => {
      fit();
      update();
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    let sum = 0;
    let lastAt = 0;
    const onWheel = (e: WheelEvent) => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0 || e.ctrlKey) return;
      if (!e.shiftKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // ปัดซ้ายขวาบนทัชแพด: เลื่อนตามนิ้ว
      const d = (e.shiftKey && e.deltaX ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 33 : 1);
      const atStart = el.scrollLeft <= 1 && d < 0;
      const atEnd = el.scrollLeft >= max - 2 && d > 0;
      if (!d || atStart || atEnd) return; // สุดขอบแล้ว ปล่อยให้หน้าเลื่อนต่อ
      e.preventDefault();
      // ล้อเมาส์ปกติส่งค่ามาก้อนใหญ่ = หนึ่งรายการ · ล้อละเอียด/ทัชแพดส่งทีละนิด จึงสะสมจนครบก่อน
      if (e.timeStamp - lastAt > 250 || Math.sign(sum) !== Math.sign(d)) sum = 0;
      lastAt = e.timeStamp;
      sum += d;
      if (Math.abs(sum) < 50) return;
      sum = 0;
      step(Math.sign(d));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", onWheel);
    };
  }, [fit, step, update]);

  // ปุ่มลูกศร: เลื่อนเกือบเต็มแถว เหลือรายการเดิมไว้หนึ่งใบให้รู้ว่าต่อจากตรงไหน
  const by = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el || !el.children.length) return;
    const [a, b] = el.children as unknown as HTMLElement[];
    const pitch = b ? b.offsetLeft - a.offsetLeft : el.clientWidth;
    step(dir * Math.max(1, Math.round(el.clientWidth / pitch) - 1));
  };

  const overflow = !(edge.start && edge.end);
  // ปุ่มมีช่องของตัวเอง ไม่ลอยทับรายการ · สุดขอบแล้วจางลงแต่ไม่หายไป ปุ่มจึงไม่ขยับตำแหน่ง
  const arrow = (dir: 1 | -1) => {
    const off = dir < 0 ? edge.start : edge.end;
    const Icon = dir < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={dir < 0 ? "เลื่อนไปทางซ้าย" : "เลื่อนไปทางขวา"}
        aria-disabled={off}
        onClick={() => !off && by(dir)}
        className={cn("panel grid h-9 w-9 shrink-0 place-items-center rounded-full transition-opacity", off ? "cursor-default opacity-35" : "hover:text-primary")}
      >
        <Icon className="h-5 w-5" />
      </button>
    );
  };

  return (
    <div className={cn(!dots && "flex items-center gap-3", className)}>
      <div
        ref={ref}
        data-more-start={edge.start ? undefined : ""}
        data-more-end={edge.end ? undefined : ""}
        role="group"
        aria-label={label}
        tabIndex={0}
        onScroll={update}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          goal.current.at = 0;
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
        className={cn(!dots && "edge-fade min-w-0 flex-1", "no-scrollbar snap-row flex select-none gap-3 overflow-x-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-2xl", rowClassName)}
      >
        {children}
      </div>
      {!dots && arrows && overflow && <div className="hidden shrink-0 gap-1.5 md:flex">{arrow(-1)}{arrow(1)}</div>}
      {dots && edge.pages > 1 && (
        <div className="mt-3 flex items-center justify-center gap-4">
          {arrows && <span className="hidden md:block">{arrow(-1)}</span>}
          <span className="flex gap-1.5" aria-hidden>
            {Array.from({ length: edge.pages }).map((_, i) => (
              <span key={i} className={cn("h-1.5 rounded-full transition-all", i === edge.page ? "w-5 bg-primary" : "w-1.5 bg-border")} />
            ))}
          </span>
          {arrows && <span className="hidden md:block">{arrow(1)}</span>}
        </div>
      )}
    </div>
  );
}
