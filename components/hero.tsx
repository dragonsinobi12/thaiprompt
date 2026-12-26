"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, Target } from "lucide-react";
import type { OpeningPost } from "@/lib/client/opening-post";
import { HeroCards } from "@/components/hero-cards";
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
 * ส่วนหัวหน้าแรก: ข้อความอยู่ซ้าย จอกว้างมีการ์ดโพสต์จริงสามใบอยู่ขวา
 * พื้นหลังขยับตลอด เครื่องที่ปิดแอนิเมชันหรือเปิด "ลดการเคลื่อนไหว" จะขยับช้าลง แต่ต้องไม่ตั้งความเร็วเป็น 0
 */
export function Hero({ posts }: { posts: OpeningPost[] }) {
  const reduced = useReducedMotion();
  return (
    <section className="relative isolate overflow-hidden border-b border-border/60">
      <AnimatedGradient variant="mist" speed={reduced ? 0.12 : 0.6} opacity={0.8} className="absolute inset-0 -z-10 h-full w-full max-lg:opacity-60" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-transparent to-background" />
      {/* โทนมืด: เข้มเฉพาะหลังข้อความ ตัวหนังสือจึงเด่น ส่วนเส้นที่ขยับด้านขวายังสดเหมือนเดิม */}
      <div className="hero-shade absolute inset-0 -z-10" />

      <div className="mx-auto flex max-w-[1180px] 2xl:max-w-[1400px] items-center justify-between gap-8 px-4 py-6 max-lg:py-7">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(30px,3.6vw,44px)] font-bold leading-[1.22] tracking-tight dark:text-white 2xl:text-[52px]">
            <span className="hero-title">แหล่งเรียนรู้และรวม&nbsp;Prompt</span>
            <br />
            สำหรับคนไทย
          </h1>
          <p className="mt-4 text-[18px] font-semibold leading-snug dark:text-white md:text-[20px]">
            {/* มือถือแยกบรรทัดไว้เลย ไม่ให้เนื้อหาด้านล่างขยับตอนฟอนต์ของเว็บโหลดเสร็จ */}
            <span className="block sm:inline-block">ไอเดียดี&nbsp;ๆ อยู่ในหัวคุณแล้ว</span>{" "}
            <span className="block sm:inline-block">เหลือแค่บอกให้ AI เข้าใจ</span>
          </p>
          <p className="mt-2 text-pretty text-[16px] leading-relaxed text-foreground/75 dark:text-white/75 md:text-[17px]">
            <span className="inline-block">ค้นหา Prompt ที่ตรงกับอาชีพของคุณ</span> <span className="inline-block">และฝึกเขียนพร้อมคำแนะนำในทุกโจทย์</span>
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/practice" className={buttonVariants({ size: "lg", className: "hero-cta" })}>
              <Target className="h-5 w-5" /> เริ่มฝึกเขียน
            </Link>
            <Button size="lg" variant="outline" onClick={() => document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" })}>
              ดูคลัง Prompt <ArrowDown className="h-5 w-5" />
            </Button>
          </div>
          <p className="mt-4 text-[14px] text-foreground/65 dark:text-white/65">
            <span className="inline-block">เริ่มใช้งานได้ฟรีทันที</span>{" "}
            <span className="inline-block">เข้าสู่ระบบเมื่อต้องการบันทึก แบ่งปันผลงาน หรือสะสม XP</span>
          </p>
        </div>
        <HeroCards posts={posts} />
      </div>
    </section>
  );
}
