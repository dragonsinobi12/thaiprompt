"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X } from "lucide-react";

/** ดูรูปผลลัพธ์เต็มจอ: ปิดด้วย Esc / แตะพื้นหลัง / ปุ่ม X (บนมือถือใช้นิ้วซูมได้) */
export function ImageLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (!mounted) return null;
  // วาดที่ <body> โดยตรง — ถ้าอยู่ในกล่องที่มี transform (แอนิเมชันของหน้า) position: fixed จะไม่เต็มจอ
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[110] flex flex-col bg-black/90 animate-in fade-in" onClick={onClose}>
      <div className="flex items-center justify-end gap-2 p-3" onClick={(e) => e.stopPropagation()}>
        <a href={src} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-[13px] font-medium text-white hover:bg-white/20">
          <ExternalLink className="h-4 w-4" /> เปิดไฟล์ต้นฉบับ
        </a>
        <button type="button" onClick={onClose} aria-label="ปิด" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="grid min-h-0 flex-1 place-items-center p-3 pt-0 sm:p-6 sm:pt-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
      </div>
    </div>,
    document.body,
  );
}
