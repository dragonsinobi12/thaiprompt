import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "ไม่เจอหน้านี้" };

/** ลิงก์ผิด หรือโพสต์ที่ลบไปแล้ว/ยังไม่เผยแพร่ */
export default function NotFound() {
  return (
    <Shell width="reading">
      <div className="py-16 text-center sm:py-24">
        <h1 className="font-display text-[clamp(26px,4vw,34px)] font-bold tracking-tight">ไม่เจอหน้านี้</h1>
        <p className="mx-auto mt-3 max-w-[46ch] text-pretty text-[16px] leading-relaxed text-muted-foreground">
          ลิงก์อาจเปลี่ยนไป หรือโพสต์นี้ถูกลบแล้ว ลองพิมพ์สิ่งที่อยากได้ในช่องค้นหาด้านบน หรือเลือกดูจากคลังได้เลย
        </p>
        <p className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/#feed" className={buttonVariants()}>ดูคลัง Prompt</Link>
          <Link href="/trending" className={buttonVariants({ variant: "outline" })}>ดูโพสต์มาแรง</Link>
        </p>
      </div>
    </Shell>
  );
}
