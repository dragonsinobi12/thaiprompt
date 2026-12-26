import { Shell } from "@/components/shell";
import { cn } from "@/lib/utils";

/**
 * โครงหน้าระหว่างรอข้อมูลจากเซิร์ฟเวอร์ (ใช้ใน loading.tsx) จัดวางเหมือนหน้าจริง หน้าจึงไม่กระตุกเมื่อข้อมูลมา
 * Next.js จะ prefetch โครงนี้ไว้ล่วงหน้า → กดเมนูแล้วหน้าเปลี่ยนทันที ไม่ต้องรอฐานข้อมูล
 * (หน้าโพสต์มีโครงของตัวเองที่ app/post/[id]/loading.tsx)
 */
const B = "animate-pulse rounded-lg bg-secondary";

export function PageSkeleton({ variant, width }: { variant: "profile" | "trending" | "form"; width?: Parameters<typeof Shell>[0]["width"] }) {
  return (
    <Shell width={width}>
      <div role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">กำลังโหลด…</span>
        {variant === "profile" && (
          <>
            <div className="flex flex-col items-center gap-4 py-4 sm:flex-row sm:justify-center sm:gap-6">
              <div className="h-28 w-28 animate-pulse rounded-full bg-secondary" />
              <div className="flex flex-col items-center gap-2.5 sm:items-start">
                <div className={cn(B, "h-7 w-44")} />
                <div className={cn(B, "h-3.5 w-36")} />
                <div className={cn(B, "h-9 w-40 rounded-full")} />
              </div>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[16/10] animate-pulse rounded-2xl bg-secondary" />)}
            </div>
          </>
        )}
        {variant === "trending" && (
          <>
            <div className={cn(B, "mx-auto h-11 w-80 max-w-full")} />
            <div className={cn(B, "mx-auto mt-3 h-4 w-96 max-w-full")} />
            <div className={cn(B, "mx-auto mb-5 mt-6 h-10 w-72 max-w-full rounded-full")} />
            <div className="mx-auto mb-7 mt-11 grid max-w-[1000px] grid-cols-2 items-end gap-3 md:grid-cols-[1fr_1.34fr_1fr] md:gap-[26px]">
              <div className="col-span-2 h-[430px] animate-pulse rounded-3xl bg-secondary md:order-2 md:col-span-1 md:h-[530px]" />
              <div className="h-[324px] animate-pulse rounded-3xl bg-secondary md:order-1 md:h-[387px]" />
              <div className="h-[324px] animate-pulse rounded-3xl bg-secondary md:order-3 md:h-[362px]" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-secondary" />)}
            </div>
          </>
        )}
        {variant === "form" && (
          <>
            <div className={cn(B, "mb-6 h-9 w-56 max-w-full")} />
            <div className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="space-y-2">
                  <div className={cn(B, "h-4 w-28")} />
                  <div className={cn(B, "h-12 w-full rounded-xl")} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Shell>
  );
}
