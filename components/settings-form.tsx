"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Check, Loader2, LogOut, Trash2 } from "lucide-react";
import { PROFESSIONS } from "@/lib/professions";
import { apiFetch } from "@/lib/client/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ProfessionIcon } from "@/components/profession-icon";
import { Avatar } from "@/components/avatar";
import { frameFor } from "@/lib/frames";
import { BackLink } from "@/components/back-link";

const field = "w-full rounded-2xl border border-muted-foreground/30 bg-background px-4 py-2.5 text-[16px] outline-none transition-colors placeholder:text-muted-foreground/85 focus:border-primary focus:ring-2 focus:ring-primary/30";
const PROVIDER: Record<string, string> = { google: "Google", facebook: "Facebook", line: "LINE", demo: "บัญชีทดสอบ" };

export function SettingsForm({
  initial,
  frames,
}: {
  initial: { id: string; name: string; handle: string; bio: string; profession: string | null; provider: string; frame: string | null; image: string | null };
  frames: string[];
}) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const { toast, refreshMe } = useApp();
  const { update } = useSession();
  const router = useRouter();

  const save = async () => {
    setBusy(true);
    try {
      await apiFetch("/api/me", { method: "PATCH", body: { name: f.name, handle: f.handle, bio: f.bio, profession: f.profession, frame: f.frame } });
      toast("บันทึกแล้ว");
      await update();
      await refreshMe();
      router.push(`/u/${f.handle}`);
      router.refresh();
    } catch {}
    setBusy(false);
  };

  const del = async () => {
    if (!window.confirm("ลบบัญชีนี้ถาวรใช่ไหม โพสต์ คะแนน รายการที่บันทึก และ XP ทั้งหมดจะถูกลบ และกู้คืนไม่ได้")) return;
    try {
      await apiFetch("/api/me", { method: "DELETE" });
      await signOut({ callbackUrl: "/" });
    } catch {}
  };

  return (
    <div>
      <BackLink href={`/u/${initial.handle}`} label="กลับไปโปรไฟล์" />
      <h1 className="mb-5 font-display text-3xl font-bold">ตั้งค่าบัญชี</h1>
      <div className="glass space-y-5 rounded-3xl p-5 sm:p-7">
        <div>
          <label htmlFor="sName" className="mb-1.5 block text-sm font-semibold">ชื่อที่แสดง</label>
          <input id="sName" className={field} value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </div>
        <div>
          <label htmlFor="sHandle" className="mb-1.5 block text-sm font-semibold">ชื่อผู้ใช้ (ลิงก์โปรไฟล์)</label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">thaiprompt/u/</span>
            <input id="sHandle" className={field} value={f.handle} maxLength={20} onChange={(e) => setF({ ...f, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })} />
          </div>
          <p className="mt-1.5 text-[13.5px] text-muted-foreground">ใช้ a-z, 0-9 และ _ ยาว 3 ถึง 20 ตัว</p>
        </div>
        <div>
          <label htmlFor="sBio" className="mb-1.5 block text-sm font-semibold">แนะนำตัวสั้น ๆ</label>
          <textarea id="sBio" className={cn(field, "min-h-[80px]")} value={f.bio} maxLength={160} onChange={(e) => setF({ ...f, bio: e.target.value })} placeholder="เช่น ครูวิทย์ที่ชอบใช้ AI ทำสื่อการสอน" />
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-semibold">อาชีพ</span>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {PROFESSIONS.map((p) => (
              <button key={p.id} type="button" aria-pressed={f.profession === p.id} onClick={() => setF({ ...f, profession: f.profession === p.id ? null : p.id })} className={cn("relative flex flex-col items-center gap-1 rounded-2xl border p-2 text-center", f.profession === p.id ? "border-primary bg-primary/10" : "border-border")}>
                {f.profession === p.id && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-primary" />}
                <ProfessionIcon p={p} size={34} />
                <span className="text-[13px] font-medium leading-tight">{p.short}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-semibold">กรอบรูปโปรไฟล์</span>
          {frames.length ? (
            <div className="flex flex-wrap gap-3">
              {[null, ...frames].map((id) => (
                <button
                  key={id ?? "none"}
                  type="button"
                  aria-pressed={f.frame === id}
                  onClick={() => setF({ ...f, frame: id })}
                  className={cn("flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-[13px] font-medium", f.frame === id ? "border-primary bg-primary/10" : "border-border")}
                >
                  <Avatar name={f.name} src={initial.image} frame={id} className="h-14 w-14 text-lg" />
                  {id ? frameFor(id)?.label ?? id : "ไม่ใส่กรอบ"}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[14.5px] text-muted-foreground">
              ยังไม่มีกรอบ ไปดูกรอบที่รับได้ที่หน้า <a href="/rewards" className="font-semibold text-primary hover:underline">รางวัล & อันดับ</a>
            </p>
          )}
        </div>
        <div className="flex justify-end"><Button onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} บันทึก</Button></div>
      </div>

      <div className="glass mt-5 space-y-3 rounded-3xl p-5 text-[14.5px] leading-relaxed sm:p-7">
        <h2 className="font-display text-lg font-bold">ข้อมูลและความเป็นส่วนตัว</h2>
        <p className="text-muted-foreground">
          คุณเข้าสู่ระบบด้วย <b className="text-foreground">{PROVIDER[f.provider] ?? f.provider}</b> เราเก็บรหัสอ้างอิงบัญชีแบบเข้ารหัสทางเดียว ชื่อที่แสดง และรูปโปรไฟล์ ไม่เก็บอีเมลหรือรหัสผ่าน
        </p>
        <p className="text-muted-foreground">รหัสผู้ใช้ สำหรับแจ้งผู้ดูแลเมื่ออยากให้ช่วย: <code className="rounded bg-secondary px-1.5 py-0.5 text-[13px]">{f.id}</code></p>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="outline" onClick={() => signOut({ callbackUrl: "/" })}><LogOut className="h-4 w-4" /> ออกจากระบบ</Button>
          <Button variant="outline" onClick={del} className="text-destructive hover:border-destructive/60"><Trash2 className="h-4 w-4" /> ลบบัญชีถาวร</Button>
        </div>
      </div>
    </div>
  );
}
