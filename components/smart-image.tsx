"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** รูปจาก URL ภายนอก (Unsplash) — ถ้าโหลดไม่ได้จะแสดงพื้นหลังไล่สีแทน ไม่ให้ UI พัง
 *  ต้องวางภายในตัวห่อที่เป็น `relative` */
export function SmartImage({
  src,
  alt,
  className,
  sizes = "(max-width: 768px) 100vw, 400px",
  priority,
}: {
  src?: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 bg-gradient-to-br from-primary/35 via-accent/20 to-transparent",
          className,
        )}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}
