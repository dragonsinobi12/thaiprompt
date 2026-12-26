"use client";

import { usePathname } from "next/navigation";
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
      title="เข้าสู่ระบบเพื่อไปต่อ"
      description={
        gate.reason
          ? `${gate.reason}ใช้บัญชีสมาชิก ส่วนการอ่าน ค้นหา และคัดลอก Prompt ทำได้เลยโดยไม่ต้องเข้าสู่ระบบ`
          : "เข้าสู่ระบบแล้วจะสร้างโพสต์ ให้คะแนน บันทึก และแสดงความคิดเห็นได้"
      }
    >
      <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} onClick={closeGate} className={buttonVariants({ className: "w-full" })}>
        เข้าสู่ระบบ
      </Link>
      <p className="mt-4 text-center text-[13.5px] text-muted-foreground">เราขอเพียงชื่อและรูปโปรไฟล์ ไม่เก็บอีเมล และไม่โพสต์อะไรในบัญชีของคุณ</p>
    </Modal>
  );
}
