"use client";

import { usePathname, useRouter } from "next/navigation";
import { useApp, type Tab } from "@/lib/store";
import { cn } from "@/lib/utils";

const TABS: [Tab | "practice", string][] = [
  ["all", "ทั้งหมด"],
  ["prompt", "Prompt"],
  ["extension", "Extension"],
  ["ai", "AI Insight"],
  ["practice", "โหมดฝึกซ้อม"],
];

export function ModeTabs() {
  const { tab, setTab } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  return (
    <div role="tablist" className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-border">
      {TABS.map(([k, label]) => {
        const selected = k === "practice" ? pathname === "/practice" : pathname === "/" && tab === k;
        return (
          <button
            key={k}
            role="tab"
            aria-selected={selected}
            onClick={() => {
              if (k === "practice") return router.push("/practice");
              setTab(k);
              if (pathname !== "/") router.push("/");
            }}
            className={cn(
              "relative whitespace-nowrap px-4 py-2.5 text-[14.5px] font-semibold transition-colors",
              selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
            {selected && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary shadow-[0_0_10px_hsl(var(--primary))]" />}
          </button>
        );
      })}
    </div>
  );
}
