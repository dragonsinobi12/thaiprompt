"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getProviders, signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { FacebookIcon, GoogleIcon, LineIcon } from "./brand-icons";

const SOCIALS: { id: "google" | "facebook" | "line"; label: string; icon: ReactNode }[] = [
  { id: "google", label: "Google", icon: <GoogleIcon className="h-5 w-5" /> },
  { id: "facebook", label: "Facebook", icon: <FacebookIcon className="h-5 w-5" /> },
  { id: "line", label: "LINE", icon: <LineIcon className="h-5 w-5" /> },
];

const LAST_KEY = "tp_last_provider";

/**
 * ปุ่มเข้าสู่ระบบด้วย Google / Facebook / LINE (คลิกเดียว)
 * - จำ provider ที่ใช้ล่าสุดและแสดงป้าย "ใช้ล่าสุด"
 * - ปุ่มของ provider ที่ยังไม่ตั้งค่า env จะถูกปิดพร้อมคำอธิบาย
 */
export function SocialButtons({
  callbackUrl = "/",
  variant = "stack",
}: {
  callbackUrl?: string;
  variant?: "stack" | "icons";
}) {
  const [enabled, setEnabled] = useState<Record<string, boolean> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    getProviders()
      .then((p) => setEnabled(Object.fromEntries(Object.keys(p ?? {}).map((k) => [k, true]))))
      .catch(() => setEnabled({}));
    try {
      setLast(localStorage.getItem(LAST_KEY));
    } catch {}
  }, []);

  const go = (id: string) => {
    setBusy(id);
    try {
      localStorage.setItem(LAST_KEY, id);
    } catch {}
    void signIn(id, { callbackUrl });
  };

  // เรียงให้ provider ที่ใช้ล่าสุดอยู่บนสุด
  const list = [...SOCIALS].sort((a, b) => (a.id === last ? -1 : b.id === last ? 1 : 0));

  return (
    <div className={cn(variant === "stack" ? "flex flex-col gap-2.5" : "flex items-center gap-2.5")}>
      {list.map((s) => {
        const ready = enabled === null ? true : !!enabled[s.id];
        const isBusy = busy === s.id;
        return (
          <button
            key={s.id}
            type="button"
            disabled={!ready || !!busy}
            onClick={() => go(s.id)}
            aria-label={`เข้าสู่ระบบด้วย ${s.label}`}
            title={ready ? `เข้าสู่ระบบด้วย ${s.label}` : `${s.label}: ยังไม่ได้ตั้งค่า (ดู .env.example)`}
            className={cn(
              "glass relative flex items-center justify-center gap-3 rounded-full font-semibold transition-all hover:border-primary/60 hover:bg-card/90 disabled:cursor-not-allowed disabled:opacity-45",
              variant === "stack" ? "h-12 w-full px-5 text-[15px]" : "h-11 w-11",
              s.id === last && ready && variant === "stack" && "border-primary/50",
            )}
          >
            {isBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : s.icon}
            {variant === "stack" && (
              <>
                <span>ดำเนินการต่อด้วย {s.label}</span>
                {s.id === last && ready && (
                  <span className="absolute right-4 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-bold text-primary">
                    ใช้ล่าสุด
                  </span>
                )}
                {!ready && (
                  <span className="absolute right-4 rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                    ยังไม่ตั้งค่า
                  </span>
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
