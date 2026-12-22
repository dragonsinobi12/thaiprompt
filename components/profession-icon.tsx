"use client";

import {
  Briefcase,
  Calculator,
  Camera,
  Clapperboard,
  Code2,
  FlaskConical,
  GraduationCap,
  Landmark,
  Megaphone,
  Palette,
  PenTool,
  Rocket,
  Scale,
  School,
  Shapes,
  Stethoscope,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { Profession } from "@/lib/professions";
import { PROFESSION_IMAGES } from "@/lib/profession-images";
import { cn } from "@/lib/utils";

export const ICONS: Record<string, LucideIcon> = {
  GraduationCap,
  School,
  Briefcase,
  Megaphone,
  Store,
  Code2,
  Palette,
  Clapperboard,
  PenTool,
  Users,
  Calculator,
  Stethoscope,
  FlaskConical,
  Rocket,
  Scale,
  Landmark,
  Camera,
  Shapes,
};

/** ไอคอนอาชีพแบบกระเบื้องนูน (ใช้รูปจริงถ้ามีใน lib/profession-images.ts) */
export function ProfessionIcon({ p, size = 56, className }: { p: Profession; size?: number; className?: string }) {
  const img = PROFESSION_IMAGES[p.id];
  const Icon = ICONS[p.icon] ?? Briefcase;
  const style = { width: size, height: size, "--h1": p.hue[0], "--h2": p.hue[1] } as CSSProperties;
  if (img) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={img} alt="" width={size} height={size} style={style} className={cn("shrink-0 rounded-[28%] object-cover", className)} />;
  }
  return (
    <span aria-hidden style={style} className={cn("icon-tile relative grid shrink-0 place-items-center overflow-hidden rounded-[28%] text-white", className)}>
      <span className="pointer-events-none absolute -left-1/4 -top-1/2 h-full w-[150%] rotate-[-18deg] bg-white/25 blur-[2px]" />
      <Icon style={{ width: size * 0.48, height: size * 0.48 }} strokeWidth={2.1} className="relative drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]" />
    </span>
  );
}
