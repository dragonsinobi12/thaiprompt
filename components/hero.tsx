"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, Target } from "lucide-react";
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

/**
 * ส่วนหัวหน้าแรก — บอกจุดเด่น (ฝึกเขียน Prompt) เป็นอันดับแรก แล้วจึงเป็นคลัง Prompt
 * แอนิเมชันพื้นหลังยังขยับช้า ๆ เมื่อเครื่องเปิด "ลดการเคลื่อนไหว" แทนการหยุดสนิท
 */
export function Hero() {
  const reduced = useReducedMotion();
  return (
    <section className="relative isolate overflow-hidden border-b border-border/60">
      <AnimatedGradient variant="mist" speed={reduced ? 0.12 : 0.6} opacity={0.9} className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/30 via-transparent to-background dark:from-black/40" />

      <div className="mx-auto max-w-[1180px] px-4 pb-8 pt-8 text-foreground dark:text-white md:pb-12 md:pt-12 md:text-center">
        <h1 className="font-display text-[clamp(28px,4.2vw,46px)] font-bold leading-[1.2] tracking-tight">
          <span className="text-gradient">แหล่งเรียนรู้และรวม Prompt</span>
          <br />
          สำหรับคนไทย
        </h1>
        <p className="mt-3.5 max-w-xl text-balance text-[16px] leading-relaxed text-foreground/75 dark:text-white/75 md:mx-auto">
          ค้นหา Prompt ภาษาไทยที่เข้ากับอาชีพของคุณ แล้วค่อย ๆ ฝึกเขียนเองทีละโจทย์ มีตัวช่วยแนะนำทุกขั้น
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3 md:justify-center">
          <Link href="/practice" className={buttonVariants({ size: "lg" })}>
            <Target className="h-5 w-5" /> เริ่มฝึกเขียน
          </Link>
          <Button
            size="lg"
            variant="outline"
            onClick={() => document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" })}
            className="dark:border-white/25 dark:bg-white/10 dark:text-white"
          >
            ดูคลัง Prompt <ArrowDown className="h-5 w-5" />
          </Button>
        </div>
        <p className="mt-4 text-[13.5px] text-foreground/65 dark:text-white/65">
          ค้นหา คัดลอก และฝึกเขียนได้ฟรีโดยไม่ต้องล็อกอิน ส่วนการบันทึก โพสต์ และเก็บ XP ต้องมีบัญชี
        </p>
      </div>
    </section>
  );
}
