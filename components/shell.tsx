import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** ความกว้างของเนื้อหา: หน้าแรก (จอใหญ่กว้างขึ้น ไม่เหลือขอบว่างมาก) / รายการการ์ด / ฟอร์มและโพสต์ / หน้าที่อ่านยาว ๆ (บรรทัดไม่ยาวเกินไป) */
const WIDTH = { feed: "max-w-[1180px] 2xl:max-w-[1400px]", wide: "max-w-[1180px]", content: "max-w-[860px]", reading: "max-w-[760px]" };

/** โครงหน้ามาตรฐาน: เนื้อหาอยู่กึ่งกลางหน้าจอเสมอ ส่วนเมนูอยู่แถบบน (คอม) หรือแถบล่าง (มือถือและแท็บเล็ต) */
export function Shell({ children, width = "wide" }: { children: ReactNode; width?: keyof typeof WIDTH }) {
  return (
    <main id="main" className={cn("mx-auto w-full min-w-0 px-4 pb-28 pt-6 lg:pb-16 lg:pt-8", WIDTH[width])}>
      {children}
    </main>
  );
}
