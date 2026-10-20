"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

type Mode = "system" | "light" | "dark";
const NEXT: Record<Mode, Mode> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<Mode, string> = { system: "ตามระบบ", light: "โหมดกลางวัน", dark: "โหมดกลางคืน" };

function apply(mode: Mode) {
  const sys = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const d = document.documentElement;
  d.classList.toggle("dark", mode === "dark" || (mode === "system" && sys));
  d.dataset.theme = mode;
}

/** สลับธีม 3 แบบ: ตามระบบ → กลางวัน → กลางคืน */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("system");

  useEffect(() => {
    const m = (document.documentElement.dataset.theme as Mode) || "system";
    setMode(m);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if ((document.documentElement.dataset.theme || "system") === "system") apply("system");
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
