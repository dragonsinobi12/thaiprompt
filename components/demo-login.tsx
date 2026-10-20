"use client";

import { useEffect, useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";

/** เข้าสู่ระบบจำลอง (เฉพาะทดสอบ) — แสดงเมื่อตั้ง ENABLE_DEMO_LOGIN=true เท่านั้น */
export function DemoLogin({ callbackUrl = "/" }: { callbackUrl?: string }) {
  const [show, setShow] = useState(false);
  const [name, setName] = useState("ผู้ทดสอบ");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getProviders().then((p) => setShow(!!p?.demo)).catch(() => {});
  }, []);

  if (!show) return null;

  const submit = async () => {
    setBusy(true);
    const res = await signIn("demo", { name, redirect: false, callbackUrl });
    if (res?.ok) window.location.assign(callbackUrl);
    else setBusy(false);
  };

  return (
    <div className="mt-5 rounded-2xl border border-dashed border-gold/50 bg-gold/5 p-3.5">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <FlaskConical className="h-3.5 w-3.5 text-gold" /> โหมดทดสอบ — ไม่ต้องมี OAuth key (ปิดด้วย ENABLE_DEMO_LOGIN=false)
      </p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <input
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          aria-label="ชื่อสำหรับบัญชีทดสอบ"
          className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
        <Button type="submit" size="sm" className="h-10" variant="outline" disabled={busy || name.trim().length < 2}>
          เข้าสู่ระบบทดสอบ
        </Button>
      </form>
    </div>
  );
}
