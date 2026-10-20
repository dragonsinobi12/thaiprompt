import Link from "next/link";
import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="border-t border-border/70 pb-24 pt-8 md:pb-8">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4 px-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <Logo className="scale-90" />
          <span className="hidden sm:inline">คลังแบ่งปันและเรียนรู้การเขียน Prompt ภาษาไทย</span>
        </div>
        <nav aria-label="ลิงก์ท้ายเว็บ" className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/guidelines" className="hover:text-foreground">แนวทางชุมชน</Link>
          <Link href="/terms" className="hover:text-foreground">เงื่อนไขการใช้บริการ</Link>
          <Link href="/privacy" className="hover:text-foreground">ความเป็นส่วนตัว</Link>
          <Link href="/rewards" className="hover:text-foreground">รางวัล</Link>
        </nav>
      </div>
    </footer>
  );
}
