"use client";

import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Toaster() {
  const { toastMsg } = useApp();
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed left-1/2 bottom-24 z-[200] max-w-[88vw] -translate-x-1/2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-lg transition-all duration-300 lg:bottom-8",
        toastMsg ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
      )}
    >
      {toastMsg}
    </div>
  );
}
