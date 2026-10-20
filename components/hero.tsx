"use client";

import { useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, Puzzle, ShieldCheck, Sparkles, Target } from "lucide-react";
import { AnimatedGradient } from "@/components/ui/animated-gradient";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const h = () => setR(m.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);
  return r;
}

const FEATURES = [
  { Icon: BriefcaseBusiness, t: "Prompt ตามอาชีพ", d: "เลือกงานของคุณ เจอ Prompt ที่ใช่" },
  { Icon: Puzzle, t: "Extension แนะนำ", d: "พร้อมวิธีติดตั้งแบบย่อ" },
  { Icon: Target, t: "ฝึกเขียน + จริยธรรม", d: "ตรวจองค์ประกอบ Prompt" },
  { Icon: ShieldCheck, t: "คัดกรองด้วย AI + คน", d: "ปลอดภัย ไม่มีโฆษณา" },
];

/**
 * ส่วนหัวหน้าแรก — พื้นหลัง AnimatedGradient (mist)
 * แก้บั๊กเดิม: เดิมตั้ง speed = 0 เมื่อเครื่องเปิด "ลดการเคลื่อนไหว" (Windows ที่ปิด Animation effects จะส่งค่านี้)
 * ทำให้ภาพนิ่งบนคอมพิวเตอร์ — ตอนนี้ยังขยับแต่ช้าลงมากแทนการหยุดสนิท
 */
export function Hero() {
  const reduced = useReducedMotion();
  const { openPicker } = useApp();

  return (
    <section className="relative isolate overflow-hidden border-b border-border/60">
      <AnimatedGradient variant="mist" speed={reduced ? 0.12 : 0.6} opacity={0.9} className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/30 via-transparent to-background dark:from-black/40" />

      <div className="mx-auto max-w-[1180px] px-4 pb-14 pt-12 md:pt-20">
        <div className="max-w-[820px] text-foreground dark:text-white">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-background/50 px-3.5 py-1 font-mono text-xs backdrop-blur dark:border-white/20 dark:bg-white/10">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
            ใช้ฟรี · ภาษาไทยเป็นหลัก · ไม่ต้องล็อกอินก็ใช้ได้
          </span>
          <h1 className="font-display text-[clamp(34px,6vw,64px)] font-bold leading-[1.08] tracking-tight">
            คลัง Prompt ภาษาไทย
            <br />
            <span className="text-gradient">สั่ง AI ให้ตรงใจ</span> ใน 1 คลิก
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-foreground/75 dark:text-white/75">
            ค้นหา คัดลอก และแบ่งปัน Prompt ที่ชุมชนช่วยคัดกรอง เลือกตามอาชีพของคุณ พร้อมโหมดฝึกซ้อมที่สอนให้เขียน Prompt เองเป็นอย่างมีจริยธรรม
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={openPicker}>
              <Sparkles className="h-5 w-5" /> เลือก Prompt ตามอาชีพ
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" })}
              className="dark:border-white/25 dark:bg-white/10 dark:text-white"
            >
              สำรวจทั้งหมด <ArrowRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1180px] px-4 pb-8">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {FEATURES.map(({ Icon, t, d }) => (
            <li key={t} className="glass flex items-center gap-3 rounded-2xl p-3.5 dark:bg-black/35 dark:text-white">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Icon className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0"><b className="block truncate text-sm">{t}</b><span className="block truncate text-xs text-muted-foreground dark:text-white/60">{d}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
