"use client";

import { ViewTransition, type ReactNode } from "react";
import { openingFor, type OpenedFrom } from "@/lib/client/opening-post";

/**
 * รูปบนการ์ดขยายต่อเนื่องเป็นรูปในหน้าโพสต์ ให้รู้ว่ากำลังเปิดใบไหน
 * (ตอนกดย้อน React เปลี่ยนหน้าทันทีโดยไม่เล่นภาพเคลื่อนไหว เพื่อคืนตำแหน่งที่เลื่อนไว้ให้ถูก)
 * ชื่อต้องไม่ซ้ำในหน้าเดียวกัน การ์ดบนส่วนหัวจึงใช้ from="hero" แยกจากการ์ดในรายการ
 * เบราว์เซอร์ที่ไม่รองรับจะเปลี่ยนหน้าตามปกติ (ความเร็วและการลดการเคลื่อนไหวอยู่ใน app/globals.css)
 */
export function PostMorph({ id, from, children }: { id: string; from?: OpenedFrom; children: ReactNode }) {
  return (
    <ViewTransition name={`${from ?? openingFor(id)?.from ?? "post"}-${id}`} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
