"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { SKILL_LABEL } from "@/lib/data";
import { AnimatedGradient } from "@/components/ui/animated-gradient";
import { Logo } from "@/components/logo";
import { SocialButtons } from "@/components/social-buttons";
import { DemoLogin } from "@/components/demo-login";

const ERRORS: Record<string, string> = {
  OAuthSignin: "เริ่มเข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่",
  OAuthCallback: "ผู้ให้บริการตอบกลับไม่สำเร็จ กรุณาลองใหม่",
  OAuthAccountNotLinked: "อีเมลนี้เคยสมัครด้วยวิธีอื่นแล้ว กรุณาเข้าสู่ระบบด้วยวิธีเดิม",
  AccessDenied: "คุณไม่ได้อนุญาตการเข้าถึง หรือไม่สามารถเข้าสู่ระบบได้",
  Configuration: "ยังตั้งค่าผู้ให้บริการไม่ครบ (ตรวจ NEXTAUTH_SECRET / OAuth keys)",
};

const PERKS = ["ให้คะแนนดาวและบันทึกโพสต์ที่ชอบ", `แบ่งปัน Prompt หรือ${SKILL_LABEL} ที่คุณใช้`, "สะสม XP เลื่อนเลเวล และรับรางวัล", "ไม่เก็บอีเมล ไม่เก็บรหัสผ่าน"];

export function LoginPanel({ callbackUrl, error }: { callbackUrl: string; error?: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  // ไปต่อเฉพาะเมื่อมีบัญชีจริงในฐานข้อมูล (session.user) — ถ้า cookie ค้างจากบัญชีที่ไม่มีแล้ว
  // (เช่น ย้าย/ล้างฐานข้อมูล) จะไม่วนกลับไปหน้าที่ต้องล็อกอินจนหน้ากะพริบ
  const loggedIn = !!session?.user?.id;
  useEffect(() => {
    if (loggedIn) router.replace(callbackUrl);
  }, [loggedIn, router, callbackUrl]);

  return (
    <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-[1180px] gap-6 p-4 lg:grid-cols-2 lg:py-8">
      {/* ด้านซ้าย: แบรนด์ + พื้นหลัง AnimatedGradient (vortex) — หมุนเฉดเป็นเขียวด้วย CSS filter */}
      <aside className="relative hidden overflow-hidden rounded-[2rem] border border-border lg:block">
        <AnimatedGradient
          variant="vortex"
          speed={0.5}
          opacity={0.35}
          className="absolute inset-0 h-full w-full [filter:hue-rotate(182deg)_saturate(1.1)_brightness(1.2)]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/20" />
        <div className="relative flex h-full flex-col justify-between p-9 text-white">
          <Logo textClassName="text-white" />
          <div>
            <h2 className="font-display text-4xl font-bold leading-tight tracking-tight">
              เขียน Prompt ให้เก่งขึ้น<br />
              <span className="bg-gradient-to-r from-[#3BE494] to-[#67E8F9] bg-clip-text text-transparent">พร้อมชุมชนคนไทย</span>
            </h2>
            <ul className="mt-6 space-y-2.5">
              {PERKS.map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-[15px] text-white/80">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-[#3BE494]/20 text-[#3BE494]"><Check className="h-3 w-3" /></span>{t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      {/* ด้านขวา: ปุ่มล็อกอิน */}
      <section className="flex items-center justify-center">
        <div className="glass w-full max-w-md rounded-[2rem] bg-card/80 p-7 sm:p-9">
          <div className="mb-6 lg:hidden"><Logo /></div>
          <h1 className="font-display text-3xl font-bold tracking-tight">เข้าสู่ระบบ / สมัครสมาชิก</h1>
          <p className="mb-6 mt-1.5 text-sm text-muted-foreground">
            เลือกบัญชีที่คุณใช้อยู่แล้ว ครั้งแรกระบบจะสร้างบัญชีให้อัตโนมัติ — การอ่านและคัดลอก Prompt ไม่ต้องล็อกอิน
          </p>
          {error && (
            <div role="alert" className="mb-4 flex items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{ERRORS[error] ?? "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่"}
            </div>
          )}
          <SocialButtons callbackUrl={callbackUrl} />
          <DemoLogin callbackUrl={callbackUrl} />
          <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
            เมื่อเข้าสู่ระบบครั้งแรก คุณจะได้อ่านและยอมรับ <Link href="/terms" className="text-primary hover:underline">เงื่อนไขการใช้บริการ</Link> และ{" "}
            <Link href="/privacy" className="text-primary hover:underline">นโยบายความเป็นส่วนตัว</Link> ก่อนเริ่มใช้งาน
          </p>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link href="/" className="font-medium text-primary hover:underline">← กลับสู่หน้าหลัก</Link>
          </p>
        </div>
      </section>
    </div>
  );
}