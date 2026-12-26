"use client";

import { useEffect } from "react";

/**
 * ส่งข้อผิดพลาด JavaScript ที่เกิดในเบราว์เซอร์ไปยังระบบ error monitoring
 * - ส่งซ้ำข้อความเดิมไม่เกิน 1 ครั้งต่อการเปิดหน้า และไม่เกิน 5 ข้อความต่อหน้า
 * - ไม่ส่งข้อมูลที่ผู้ใช้พิมพ์ ส่งเฉพาะข้อความ error, stack และ path
 */
export function ErrorReporter() {
  useEffect(() => {
    const sent = new Set<string>();
    const send = (message: string, stack?: string) => {
      if (!message || sent.has(message) || sent.size >= 5) return;
      // ข้อผิดพลาดจากส่วนขยายของเบราว์เซอร์หรือสคริปต์ภายนอก ไม่ใช่ของระบบ
      if (/extension:\/\/|ResizeObserver loop|Script error\.?$/i.test(`${message} ${stack ?? ""}`)) return;
      // React #419 = ส่วนนั้นหยุดที่เซิร์ฟเวอร์ (รวมถึงโพสต์หรือโปรไฟล์ที่ไม่มีอยู่) ถ้าเป็นข้อผิดพลาดจริง เซิร์ฟเวอร์รายงานเองแล้ว
      if (/React error #419|could not finish this Suspense boundary/.test(message)) return;
      sent.add(message);
      const body = JSON.stringify({ message: message.slice(0, 500), stack: stack?.slice(0, 4000), path: location.pathname });
      fetch("/api/client-errors", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
    };
    const onError = (e: ErrorEvent) => send(e.message, e.error instanceof Error ? e.error.stack : undefined);
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason;
      // ข้อผิดพลาดจาก API ที่แสดงให้ผู้ใช้แล้ว (เช่น ต้องล็อกอิน) ไม่ต้องรายงาน
      if (r && typeof r === "object" && "status" in r) return;
      send(r instanceof Error ? r.message : String(r), r instanceof Error ? r.stack : undefined);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
