"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** อวาตาร์: รูปจากโซเชียล/Unsplash ถ้าโหลดไม่ได้จะแสดงตัวอักษรแรกบนพื้นไล่สี */
export function Avatar({
  name,
  src,
  className,
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={cn(
        "relative inline-grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-gradient-to-br from-primary/40 to-accent/40 text-sm font-bold text-foreground",
        className,
      )}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden>{(name || "?").trim().charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
