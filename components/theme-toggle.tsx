"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

type Mode = "system" | "light" | "dark";
const NEXT: Record<Mode, Mode> = { dark: "light", light: "system", system: "dark" };
const LABEL: Record<Mode, string> = { system: "ตามระบบ", light: "โหมดกลางวัน", dark: "โหมดกลางคืน" };

function apply(mode: Mode) {
  const sys = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const d = document.documentElement;
  const dark = mode === "dark" || (mode === "system" && sys);
  d.classList.toggle("dark", dark);
  d.dataset.theme = mode;
  // สีแถบเบราว์เซอร์บนมือถือให้ตรงกับธีมที่ใช้อยู่
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#050505" : "#f4f8f6");
}

/** สลับธีม 3 แบบ: กลางคืน (ค่าเริ่มต้น) → กลางวัน → ตามระบบ */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("dark");

  useEffect(() => {
    const m = (document.documentElement.dataset.theme as Mode) || "dark";
    setMode(m);
    apply(m);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (document.documentElement.dataset.theme === "system") apply("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const toggle = () => {
    const next = NEXT[mode];
    setMode(next);
    apply(next);
    try {
      localStorage.setItem("tp-theme", next);
    } catch {}
  };

  const Icon = mode === "system" ? Monitor : mode === "light" ? Sun : Moon;
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={`ธีม: ${LABEL[mode]} (กดเพื่อเปลี่ยนเป็น${LABEL[NEXT[mode]]})`} title={`ธีม: ${LABEL[mode]}`}>
      <Icon className="h-[18px] w-[18px]" />
    </Button>
  );
}
