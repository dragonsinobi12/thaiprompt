"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X, ZoomIn, ZoomOut } from "lucide-react";

const tool = "inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-white/20";

/**
 * ดูรูปผลลัพธ์เต็มจอ: เปิดมาเห็นครบทั้งรูปเสมอ กดที่รูปเพื่อขยายอ่านตัวหนังสือเล็ก ๆ แล้วเลื่อนดูได้
 * ปิดด้วย Esc / แตะพื้นหลัง / ปุ่มปิด
 */
export function ImageLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  /** จุดที่กดบนรูป (0–1) เพื่อให้ขยายแล้วยังเห็นตรงจุดนั้น */
  const focal = useRef({ x: 0.5, y: 0.5 });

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
  // ย้ายโฟกัสเข้ามาเมื่อเปิด และคืนให้ปุ่มเดิมเมื่อปิด (ใช้แป้นพิมพ์ต่อจากที่เดิมได้)
  useEffect(() => {
    if (!mounted) return;
    const from = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus({ preventScroll: true });
    return () => from?.focus({ preventScroll: true });
  }, [mounted]);
  useLayoutEffect(() => {
    const b = box.current;
    const i = img.current;
    if (!zoomed || !b || !i) return;
    b.scrollLeft = focal.current.x * i.offsetWidth - b.clientWidth / 2;
    b.scrollTop = focal.current.y * i.offsetHeight - b.clientHeight / 2;
  }, [zoomed]);

  const toggle = (e: MouseEvent) => {
    e.stopPropagation();
    const r = img.current?.getBoundingClientRect();
    const onImage = r && e.target === img.current;
    focal.current = onImage ? { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } : { x: 0.5, y: 0.5 };
    setZoomed((z) => !z);
  };

  if (!mounted) return null;
  // วาดที่ <body> โดยตรง — ถ้าอยู่ในกล่องที่มี transform (แอนิเมชันของหน้า) position: fixed จะไม่เต็มจอ
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[110] flex flex-col bg-black/90 animate-in fade-in" onClick={onClose}>
      <div className="flex shrink-0 items-center justify-end gap-2 p-3" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={toggle} aria-pressed={zoomed} className={tool}>
          {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />} {zoomed ? "พอดีจอ" : "ขยาย"}
        </button>
        <a href={src} target="_blank" rel="noopener" className={tool}>
          <ExternalLink className="h-4 w-4" /> เปิดไฟล์ต้นฉบับ
        </a>
        <button ref={closeBtn} type="button" onClick={onClose} aria-label="ปิด" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
          <X className="h-5 w-5" />
        </button>
      </div>
      {/* แถวต้องเป็น minmax(0,1fr): ถ้าปล่อยเป็น auto แถวจะสูงตามรูปจริง แล้ว max-h-full ไม่มีผล รูปล้นใต้จอ */}
      <div ref={box} className={zoomed ? "min-h-0 flex-1 overflow-auto overscroll-contain" : "grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center p-3 pt-0 sm:p-6 sm:pt-0"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={img}
          src={src}
          alt={alt}
          onClick={toggle}
          style={zoomed ? { width: `max(160%, ${img.current?.naturalWidth ?? 0}px)` } : undefined}
          className={zoomed ? "block h-auto max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in rounded-lg object-contain shadow-2xl"}
        />
      </div>
    </div>,
    document.body,
  );
}
