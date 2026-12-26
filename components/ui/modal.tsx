"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** กล่องโต้ตอบ: ปิดด้วย Esc / คลิกพื้นหลัง, ล็อกการเลื่อนหน้า, โฟกัสเข้ากล่องอัตโนมัติ */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-md animate-in fade-in"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "panel relative my-auto w-full max-w-md rounded-3xl p-6 outline-none animate-in zoom-in-95 slide-in-from-bottom-2",
          className,
        )}
      >
        <button
          onClick={onClose}
          aria-label="ปิด"
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <h2 className="pr-8 font-display text-xl font-bold tracking-tight">{title}</h2>
        {description && <p className="mb-4 mt-1.5 text-pretty text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
        {children}
      </div>
    </div>
  );
}
