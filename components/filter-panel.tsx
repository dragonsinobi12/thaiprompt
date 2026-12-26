"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, SKILL_LABEL } from "@/lib/data";
import { useApp, type Sort, type Tab } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const TYPES: [Tab, string, string][] = [
  ["all", "ทุกชนิด", `Prompt ${SKILL_LABEL} และเคล็ดลับการใช้ AI`],
  ["prompt", "Prompt อย่างเดียว", "ข้อความที่คัดลอกไปวางใน AI ได้เลย"],
  ["ai", "เคล็ดลับ AI", "เทคนิคการเขียน Prompt โดยทีมงาน"],
  ["extension", SKILL_LABEL, "Skill ที่ติดตั้งให้ AI ครั้งเดียว แล้ว AI เรียกใช้เองเมื่องานตรงกัน"],
];
export const SORTS: [Sort, string][] = [
  ["popular", "คัดลอกมากที่สุด"],
  ["trending", "มาแรง 14 วันล่าสุด"],
  ["rating", "คะแนนสูงสุด"],
  ["new", "ล่าสุด"],
];

const chip = (on: boolean) =>
  cn("rounded-full border px-3 py-1.5 text-[14px] font-medium transition-colors", on ? "border-primary bg-primary/12 text-primary" : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground");

function Group({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={id}>
      <p id={id} className="text-[14.5px] font-semibold">{label}</p>
      {hint && <p className="mb-2 text-[13px] text-muted-foreground">{hint}</p>}
      <div className={cn("flex flex-wrap gap-1.5", !hint && "mt-2")}>{children}</div>
    </div>
  );
}

/**
 * ตัวกรองรอง (ประเภทงาน ชนิดเนื้อหา การเรียง) รวมไว้หลังปุ่มเดียว
 * อาชีพเป็นตัวกรองหลักเพียงชั้นเดียวที่เห็นตั้งแต่แรก — ลดตัวเลือกราว 30 ปุ่มที่เคยบังรายการ Prompt
 */
export function FilterPanel() {
  const { tab, setTab, cat, setCat, sort, setSort } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const active = Number(tab !== "all") + Number(!!cat) + Number(sort !== "popular");

  useEffect(() => {
    if (!open) return;
    // ปุ่มอยู่ใกล้ขอบล่างของจอ: เลื่อนให้เห็นตัวเลือกครบ ไม่ต้องเลื่อนหาเอง
    panel.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const typeHint = TYPES.find(([k]) => k === tab)?.[2];
  return (
    <div ref={ref} className="sm:relative">
      <Button size="sm" variant="outline" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
        <SlidersHorizontal className="h-4 w-4" /> ตัวกรองเพิ่มเติม
        {active > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">{active}</span>}
      </Button>
      {open && (
        <div ref={panel} id={panelId} className="panel absolute inset-x-0 top-full z-40 mt-2 scroll-mb-20 space-y-4 rounded-2xl p-4 sm:left-auto sm:w-[420px] lg:scroll-mb-4">
          <Group label="ประเภทงาน" hint="อยากให้ AI ช่วยงานอะไร เลือกพร้อมกับอาชีพได้">
            <button type="button" role="radio" aria-checked={!cat} onClick={() => setCat(null)} className={chip(!cat)}>ทุกประเภท</button>
            {CATEGORIES.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={cat === c} onClick={() => setCat(c)} className={chip(cat === c)}>{c}</button>
            ))}
          </Group>
          <Group label="ชนิดเนื้อหา" hint={typeHint}>
            {TYPES.map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={tab === k} onClick={() => setTab(k)} className={chip(tab === k)}>{l}</button>
            ))}
          </Group>
          <Group label="เรียงตาม">
            {SORTS.map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={sort === k} onClick={() => setSort(k)} className={chip(sort === k)}>{l}</button>
            ))}
          </Group>
          <div className="flex justify-between border-t border-border pt-3">
            <Button size="sm" variant="ghost" disabled={!active} onClick={() => { setTab("all"); setCat(null); setSort("popular"); }}>ล้างตัวกรอง</Button>
            <Button size="sm" onClick={() => setOpen(false)}>ดูผลลัพธ์</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** ตัวกรองที่เปิดใช้อยู่ — กดกากบาทเพื่อเอาออกทีละตัว */
export function FilterChip({ label, onRemove, icon }: { label: string; onRemove: () => void; icon?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 py-1 pl-2.5 pr-1.5 text-[13px] font-semibold">
      {icon}
      {label}
      <button type="button" onClick={onRemove} aria-label={`เลิกกรอง ${label}`} className="rounded-full p-0.5 hover:bg-primary/20">
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}
