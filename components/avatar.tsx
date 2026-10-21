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
  const Emblem = f ? EMBLEMS[f.emblem] : null;
  return (
    <span
      title={f ? `กรอบ ${f.label}` : undefined}
      className={cn(
        "relative inline-grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold text-foreground",
        !f && "overflow-hidden border border-border",
        className,
      )}
    >
      {/* รูป/ตัวอักษรเต็มกล่อง ขอบจะถูกวงกรอบทับ จึงไม่เหลื่อมเมื่อย่อ-ขยายหน้าเว็บ */}
      <span className="absolute inset-0 grid place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary/40 to-accent/40">
        {src && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={name} referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden>{(name || "?").trim().charAt(0).toUpperCase()}</span>
        )}
      </span>
      {f && (
        // วงกรอบเป็นชิ้นเดียวจากกล่องเดียวกับรูป: ขอบนอก = สีกรอบ, ขอบใน = ช่องว่างสีพื้นหลัง
        <span aria-hidden className="avatar-frame pointer-events-none absolute inset-0 rounded-full" style={{ ["--frame-ring" as string]: f.ring }} />
      )}
      {f && emblem && Emblem && (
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
