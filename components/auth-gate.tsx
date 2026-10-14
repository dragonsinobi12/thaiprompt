"use client";

import { usePathname } from "next/navigation";
import { Zap } from "lucide-react";
import Link from "next/link";
import { Modal } from "@/components/ui/modal";
import { buttonVariants } from "@/components/ui/button";
import { useApp } from "@/lib/store";

/** แจ้งให้เข้าสู่ระบบเมื่อผู้ใช้ทำสิ่งที่ต้องล็อกอิน (ให้คะแนน/บันทึก/โพสต์/คอมเมนต์)
 *  อ่าน ค้นหา และคัดลอก Prompt ยังทำได้โดยไม่ต้องล็อกอิน */
export function AuthGate() {
  const { gate, closeGate } = useApp();
  const pathname = usePathname() || "/";

  return (
    <Modal
      open={gate.open}
      onClose={closeGate}
      title="เข้าสู่ระบบก่อนดำเนินการต่อ"
      description={
        gate.reason
          ? `${gate.reason}ทำได้เมื่อเข้าสู่ระบบ — การอ่านและคัดลอก Prompt ไม่ต้องล็อกอิน`
          : "เข้าสู่ระบบเพื่อสร้างโพสต์ ให้คะแนน บันทึก และแสดงความคิดเห็น"
      }
    >
      <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} onClick={closeGate} className={buttonVariants({ className: "w-full" })}>
        ไปหน้าเข้าสู่ระบบ
      </Link>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Zap className="h-3.5 w-3.5 text-primary" />
        เราไม่โพสต์อะไรในบัญชีของคุณ และใช้เพียงชื่อ อีเมล และรูปโปรไฟล์
      </p>
    </Modal>
  );
}
