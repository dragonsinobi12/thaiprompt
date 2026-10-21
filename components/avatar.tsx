"use client";

import { useState } from "react";
import { Award, Crown, Sprout } from "lucide-react";
import { frameFor } from "@/lib/frames";
import { cn } from "@/lib/utils";

const EMBLEMS = { sprout: Sprout, award: Award, crown: Crown };

/**
 * อวาตาร์: รูปจากโซเชียล ถ้าโหลดไม่ได้จะแสดงตัวอักษรแรกบนพื้นไล่สี
 * frame = กรอบรูปโปรไฟล์ที่ได้จากรางวัล (แสดงเป็นวงสี + เหรียญเล็กมุมขวาล่าง)
 */
export function Avatar({
  name,
  src,
  className,
  frame,
  emblem = true,
}: {
  name: string;
  src?: string | null;
  className?: string;
  frame?: string | null;
  emblem?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const f = frameFor(frame);
  const inner = (
    <span
      style={f ? { fontSize: "inherit" } : undefined}
      className={cn(
        "relative inline-grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-gradient-to-br from-primary/40 to-accent/40 text-sm font-bold text-foreground",
        f && "h-full w-full border-2 border-background",
        !f && className,
      )}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden>{(name || "?").trim().charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
  if (!f) return inner;
  const Emblem = EMBLEMS[f.emblem];
  return (
    <span
      title={`กรอบ ${f.label}`}
      className={cn("relative inline-block h-9 w-9 shrink-0 rounded-full p-[2px] text-sm font-bold", className)}
      style={{ background: f.ring }}
    >
      {inner}
      {emblem && (
        <span
          aria-hidden
          className="absolute -bottom-[6%] -right-[6%] grid aspect-square w-[40%] max-w-7 place-items-center rounded-full border-2 border-background text-white"
          style={{ background: f.badge }}
        >
          <Emblem className="h-[62%] w-[62%]" strokeWidth={2.5} />
        </span>
      )}
    </span>
  );
}
