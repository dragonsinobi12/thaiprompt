"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { Button, buttonVariants } from "@/components/ui/button";

/** หน้าที่โหลดไม่สำเร็จ: เมนูยังใช้ได้ และลองใหม่ได้ทันที */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // ส่งต่อให้ ErrorReporter (ฟัง window "error" อยู่) เพื่อให้ผู้ดูแลเห็น
    if (typeof reportError === "function") reportError(error instanceof Error ? error : new Error(String(error)));
  }, [error]);

  return (
    <Shell width="reading">
      <div role="alert" className="py-16 text-center sm:py-24">
        <h1 className="font-display text-[clamp(26px,4vw,34px)] font-bold tracking-tight">หน้านี้ยังโหลดไม่ได้</h1>
        <p className="mx-auto mt-3 max-w-[46ch] text-pretty text-[16px] leading-relaxed text-muted-foreground">
          ระบบขัดข้องชั่วคราว ลองโหลดอีกครั้งได้เลย ถ้ายังไม่ได้ ลองกลับมาใหม่ในอีกสักครู่
        </p>
        <p className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={() => retry()}>ลองอีกครั้ง</Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>กลับหน้าแรก</Link>
        </p>
      </div>
    </Shell>
  );
}
