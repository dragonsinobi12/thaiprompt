"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, Check, Minus, Target } from "lucide-react";
import { AnimatedGradient } from "@/components/ui/animated-gradient";
import { Button, buttonVariants } from "@/components/ui/button";
import { evaluateRubric, GENERIC_RUBRIC } from "@/lib/practice";
import { cn } from "@/lib/utils";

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

const SAMPLES = [
  { label: "แบบสั้น", text: "ช่วยเขียนประกาศปิดร้านให้หน่อย" },
  { label: "แบบครบ", text: "คุณคือแอดมินเพจร้านกาแฟ เขียนประกาศปิดร้านวันที่ 5-7 มกราคม สำหรับลูกค้าประจำ ไม่เกิน 4 บรรทัด ห้ามแต่งเหตุผลเพิ่ม" },
];

/** ช่องทดลองตรวจองค์ประกอบ Prompt บนหน้าแรก — ให้เห็นจุดเด่นของเว็บทันทีโดยไม่ต้องเข้าหน้าอื่นหรือล็อกอิน */
function TryChecker() {
  const [text, setText] = useState(SAMPLES[0].text);
  const result = useMemo(() => evaluateRubric(text, GENERIC_RUBRIC), [text]);
  const missing = result.find((r) => !r.pass);
  const n = result.filter((r) => r.pass).length;
  return (
    <section aria-label="ลองตรวจ Prompt" className="glass rounded-3xl p-5 dark:bg-black/40">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">ลองตรวจ Prompt ของคุณ</h2>
        <span className="flex gap-1.5">
          {SAMPLES.map((s) => (
            <button key={s.label} type="button" onClick={() => setText(s.text)} aria-pressed={text === s.text} className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", text === s.text ? "border-primary bg-primary/12 text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
              {s.label}
            </button>
          ))}
        </span>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 600))}
        aria-label="พิมพ์ Prompt ที่ต้องการตรวจ"
        className="min-h-[104px] w-full resize-none rounded-2xl border border-border bg-background/70 px-3.5 py-2.5 text-[14.5px] leading-relaxed outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
      <ul className="mt-2.5 grid grid-cols-2 gap-1.5" aria-label="องค์ประกอบที่ตรวจพบ">
        {result.map((r) => (
          <li key={r.key} className={cn("flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[13px] font-semibold", r.pass ? "border-type-prompt/40 bg-type-prompt/10" : "border-border bg-background/40 text-muted-foreground")}>
            <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full", r.pass ? "bg-type-prompt text-background" : "bg-secondary")}>
              {r.pass ? <Check className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
            </span>
            {r.label}
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-2.5 min-h-[40px] text-[13px] leading-snug text-muted-foreground">
        {missing ? <><b className="text-foreground">ครบ {n} จาก 4 · เพิ่ม{missing.label}:</b> {missing.hint}</> : <><b className="text-foreground">ครบทั้ง 4 องค์ประกอบ</b> ลองทำโจทย์จริงต่อในโหมดฝึกซ้อม</>}
      </p>
    </section>
  );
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

      <div className="mx-auto grid max-w-[1180px] items-center gap-8 px-4 pb-8 pt-8 md:pt-10 lg:grid-cols-[1.1fr_1fr] lg:pb-10">
        <div className="text-foreground dark:text-white">
          <h1 className="font-display text-[clamp(30px,4.6vw,50px)] font-bold leading-[1.15] tracking-tight">
            <span className="text-gradient">เขียน Prompt ให้เป็น</span>
            <br />
            ไม่ใช่แค่คัดลอกไปวาง
          </h1>
          <p className="mt-3.5 max-w-xl text-[16px] leading-relaxed text-foreground/75 dark:text-white/75">
            ฝึกเขียนคำสั่ง AI ภาษาไทยทีละโจทย์ พร้อมตัวตรวจที่บอกว่ายังขาดอะไร หรือเริ่มจาก Prompt ตามอาชีพของคุณ
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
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
        {/* จอเล็กซ่อนไว้ เพื่อให้เห็น Prompt เร็วขึ้น (มีปุ่ม "เริ่มฝึกเขียน" และเมนูฝึกซ้อมแทน) */}
        <div className="hidden lg:block"><TryChecker /></div>
      </div>
    </section>
  );
}
