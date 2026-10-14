"use client";

import { useEffect, useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";

/** เข้าสู่ระบบจำลอง (เฉพาะทดสอบ) — แสดงเมื่อเปิด ENABLE_DEMO_LOGIN */
export function DemoLogin({
  callbackUrl = "/",
  onDone,
}: {
  callbackUrl?: string;
  onDone?: () => void;
}) {
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("demo@thaiprompt.dev");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getProviders().then((p) => setShow(!!p?.demo)).catch(() => {});
  }, []);

  if (!show) return null;

  const submit = async () => {
    setBusy(true);
    const res = await signIn("demo", { email, redirect: false, callbackUrl });
    setBusy(false);
    if (res?.ok) {
      onDone?.();
      window.location.assign(callbackUrl);
    }
  };

  return (
    <div className="mt-5 rounded-2xl border border-dashed border-border p-3.5">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <FlaskConical className="h-3.5 w-3.5" /> โหมดทดสอบ — ไม่ต้องมี OAuth key
      </p>
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="อีเมลเดโม"
          className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
        <Button size="sm" className="h-10" variant="outline" onClick={submit} disabled={busy}>
          เข้าสู่ระบบเดโม
        </Button>
      </div>
    </div>
  );
}
