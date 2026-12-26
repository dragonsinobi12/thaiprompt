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

      <div className="mx-auto flex max-w-[1180px] 2xl:max-w-[1400px] items-center justify-between gap-8 px-4 py-6 max-lg:py-7">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(30px,3.6vw,44px)] font-bold leading-[1.24] tracking-tight">
            แหล่งเรียนรู้และรวม&nbsp;Prompt
            <br />
            สำหรับคนไทย
          </h1>
          <p className="mt-3 text-[17px] font-semibold leading-snug md:text-[19px]">
            {/* มือถือแยกบรรทัดไว้เลย ไม่ให้เนื้อหาด้านล่างขยับตอนฟอนต์ของเว็บโหลดเสร็จ */}
            <span className="block sm:inline-block">ไอเดียดี&nbsp;ๆ อยู่ในหัวคุณแล้ว</span>{" "}
            <span className="block sm:inline-block">เหลือแค่บอกให้ AI เข้าใจ</span>
          </p>
          <p className="mt-1 max-w-xl text-pretty text-[16px] leading-relaxed text-muted-foreground">
            เริ่มจาก Prompt ที่ตรงกับอาชีพของคุณ แล้วลอง<span className="whitespace-nowrap">เขียนเองทีละโจทย์</span> เราจะช่วยบอกว่า<span className="whitespace-nowrap">ควรเติมอะไร</span>
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/practice" className={buttonVariants({ size: "lg" })}>
              <Target className="h-5 w-5" /> เริ่มฝึกเขียน
            </Link>
            <Button size="lg" variant="outline" onClick={() => document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" })}>
              ดูคลัง Prompt <ArrowDown className="h-5 w-5" />
            </Button>
          </div>
          <p className="mt-3 text-[14px] text-muted-foreground">
            <span className="mr-1.5 inline-block">ค้นหา คัดลอก และฝึกเขียนได้เลย ฟรี ไม่ต้องเข้าสู่ระบบ</span>{" "}
            <span className="inline-block">อยากบันทึก โพสต์ หรือเก็บ XP เมื่อไร ค่อยเข้าสู่ระบบตอนนั้น</span>
          </p>
        </div>
        <HeroCards posts={posts} />
      </div>
    </section>
  );
}
