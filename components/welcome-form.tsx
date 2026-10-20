"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { PROFESSIONS } from "@/lib/professions";
import { TERMS_UPDATED_TH } from "@/lib/terms";
import { apiFetch } from "@/lib/client/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { ProfessionIcon } from "@/components/profession-icon";

/** หน้าต้อนรับหลังล็อกอินครั้งแรก = ขั้นตอน "สมัครสมาชิก": ตั้งชื่อ เลือกอาชีพ และยอมรับเงื่อนไขการใช้บริการ */
export function WelcomeForm({ next, name: initialName, profession: initialProf, returning }: { next: string; name: string; profession: string | null; returning: boolean }) {
  const [name, setName] = useState(initialName);
  const [prof, setProf] = useState<string | null>(initialProf);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const { update } = useSession();
  const { refreshMe, setProfession } = useApp();
  const router = useRouter();

  const go = async () => {
    setBusy(true);
    try {
      await apiFetch("/api/me", { method: "PATCH", body: { name, profession: prof, acceptTerms: true } });
      if (prof) setProfession(prof);
      await update();
      await refreshMe();
      router.replace(next);
      router.refresh();
    } catch {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 pb-28">
      <div className="mb-6 flex justify-center"><Logo /></div>
      <div className="glass rounded-[2rem] p-6 sm:p-9">
        <h1 className="font-display text-3xl font-bold tracking-tight">{returning ? "เงื่อนไขการใช้บริการมีการปรับปรุง" : "ยินดีต้อนรับสู่ ThaiPrompt 👋"}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {returning ? `กรุณาอ่านและยอมรับเงื่อนไขฉบับวันที่ ${TERMS_UPDATED_TH} เพื่อใช้งานต่อ` : "อีกขั้นเดียวก็เริ่มใช้งานได้ — ตั้งชื่อที่แสดงและบอกเราว่าคุณทำงานอะไร เพื่อแนะนำ Prompt ที่ตรงกับคุณ"}
        </p>

        {!returning && (
          <>
            <label htmlFor="wName" className="mb-1.5 mt-6 block text-sm font-semibold">ชื่อที่แสดงต่อสาธารณะ</label>
            <input id="wName" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30" />
            <p className="mt-1 text-xs text-muted-foreground">ใช้ชื่อเล่นได้ ไม่จำเป็นต้องเป็นชื่อจริง</p>

            <span className="mb-2 mt-6 block text-sm font-semibold">คุณทำงานอะไร? <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span></span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {PROFESSIONS.map((p) => (
                <button key={p.id} type="button" aria-pressed={prof === p.id} onClick={() => setProf(prof === p.id ? null : p.id)} className={cn("relative flex flex-col items-center gap-1 rounded-2xl border p-2 text-center transition-colors", prof === p.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/40")}>
                  {prof === p.id && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-primary" />}
                  <ProfessionIcon p={p} size={38} />
                  <span className="text-[11.5px] font-semibold leading-tight">{p.short}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="mt-6 rounded-2xl border border-border bg-background/50 p-4 text-sm">
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><ShieldCheck className="h-4 w-4 text-primary" /> สรุปสั้น ๆ ก่อนกดยอมรับ</p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>เราเก็บเฉพาะชื่อที่แสดง รูปโปรไฟล์ และรหัสอ้างอิงบัญชีแบบเข้ารหัส — ไม่เก็บอีเมลหรือรหัสผ่าน</li>
            <li>โพสต์และความคิดเห็นจะถูกตรวจด้วย AI และผู้ดูแลก่อนแสดง เพื่อป้องกันเนื้อหาผิดกฎหมาย</li>
            <li>ห้ามใส่ข้อมูลส่วนบุคคลของผู้อื่น และห้ามโพสต์เนื้อหาที่ละเมิดลิขสิทธิ์</li>
            <li>XP และรางวัลไม่มีมูลค่าเป็นเงิน และอาจเปลี่ยนแปลงได้</li>
            <li>คุณลบบัญชีและข้อมูลทั้งหมดได้เองทุกเมื่อที่หน้าตั้งค่า</li>
          </ul>
        </div>
        <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />
          <span>
            ฉันได้อ่านและยอมรับ <Link href="/terms" target="_blank" className="font-semibold text-primary hover:underline">เงื่อนไขการใช้บริการ</Link>,{" "}
            <Link href="/privacy" target="_blank" className="font-semibold text-primary hover:underline">นโยบายความเป็นส่วนตัว</Link> และ{" "}
            <Link href="/guidelines" target="_blank" className="font-semibold text-primary hover:underline">แนวทางชุมชน</Link>
          </span>
        </label>
        <Button size="lg" className="mt-6 w-full" disabled={!agree || busy || name.trim().length < 2} onClick={go}>
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} {returning ? "ยอมรับและใช้งานต่อ" : "เริ่มใช้งาน ThaiPrompt"}
        </Button>
      </div>
    </div>
  );
}
