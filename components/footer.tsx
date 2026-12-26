import Link from "next/link";
import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="border-t border-border/70 pb-28 pt-8 lg:pb-8">
      <div className="mx-auto flex max-w-[1180px] 2xl:max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <Logo className="scale-90" />
          <span className="hidden sm:inline">แหล่งเรียนรู้และรวม Prompt สำหรับคนไทย</span>
        </div>
        <nav aria-label="ลิงก์ท้ายเว็บ" className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/practice" className="hover:text-foreground">โหมดฝึกซ้อม</Link>
          <Link href="/rewards" className="hover:text-foreground">รางวัล & อันดับ</Link>
          <Link href="/guidelines" className="hover:text-foreground">แนวทางและเกณฑ์คัดกรอง</Link>
          <Link href="/terms" className="hover:text-foreground">เงื่อนไขการใช้บริการ</Link>
          <Link href="/privacy" className="hover:text-foreground">ความเป็นส่วนตัว</Link>
        </nav>
      </div>
    </footer>
  );
}
