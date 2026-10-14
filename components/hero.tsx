"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Puzzle, ShieldCheck, Sparkles, Target } from "lucide-react";
import { AnimatedGradient } from "@/components/ui/animated-gradient";
import { Button, buttonVariants } from "@/components/ui/button";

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
  { Icon: Sparkles, t: "Prompt พร้อมใช้", d: "คัดลอกแล้ววางได้ทันที" },
  { Icon: Puzzle, t: "Extension แนะนำ", d: "พร้อมวิธีติดตั้งแบบย่อ" },
  { Icon: Target, t: "ฝึกเขียน + จริยธรรม", d: "ตรวจองค์ประกอบ Prompt" },
  { Icon: ShieldCheck, t: "ชุมชนคัดกรอง", d: "ให้คะแนนดาว ไม่มีโฆษณา" },
];

/** ส่วนหัวหน้าแรก — พื้นหลัง AnimatedGradient (mist) โทน Obsidian × Emerald
 *  สีริบบิ้นกำหนดใน components/ui/animated-gradient.tsx (ตัวแปร tint ของ MIST_SHADER) */
export function Hero() {
  const reduced = useReducedMotion();

  return (
    <section className="relative isolate overflow-hidden border-b border-border/60">
      <AnimatedGradient variant="mist" speed={reduced ? 0 : 0.6} opacity={0.8} className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/40 via-transparent to-background" />

      <div className="mx-auto max-w-[1180px] px-4 pb-16 pt-14 md:pt-20">
        <div className="max-w-[820px] text-white">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 font-mono text-xs backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#3BE494]" />
            ใช้ฟรี · ภาษาไทยเป็นหลัก · ไม่ต้องล็อกอินก็ใช้ได้
          </span>
          <h1 className="font-display text-[clamp(34px,6vw,64px)] font-bold leading-[1.08] tracking-tight">
            คลัง Prompt ภาษาไทย
            <br />
            <span className="bg-gradient-to-r from-[#3BE494] to-[#67E8F9] bg-clip-text text-transparent">สั่ง AI ให้ตรงใจ</span> ใน 1 คลิก
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/75">
            ค้นหา คัดลอก และแบ่งปัน Prompt ที่ชุมชนช่วยคัดกรอง พร้อมโหมดฝึกซ้อมที่สอนให้คุณเขียน Prompt เองเป็น และใช้ AI อย่างมีจริยธรรม
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" })}>
              สำรวจ Prompt <ArrowRight className="h-5 w-5" />
            </Button>
            <Link
              href="/practice"
              className={buttonVariants({ size: "lg", variant: "outline", className: "border-white/25 bg-white/10 text-white hover:text-white" })}
            >
              ฝึกเขียน Prompt
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1180px] px-4 pb-8">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {FEATURES.map(({ Icon, t, d }) => (
            <li key={t} className="glass flex items-center gap-3 rounded-2xl bg-black/35 p-3.5 text-white">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#3BE494]/15 text-[#3BE494]"><Icon className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0"><b className="block truncate text-sm">{t}</b><span className="block truncate text-xs text-white/60">{d}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}