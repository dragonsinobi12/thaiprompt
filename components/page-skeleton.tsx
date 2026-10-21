import { Shell } from "@/components/shell";

/**
 * โครงหน้าระหว่างรอข้อมูลจากเซิร์ฟเวอร์ (ใช้ใน loading.tsx)
 * Next.js จะ prefetch โครงนี้ไว้ล่วงหน้า → กดเมนูแล้วหน้าเปลี่ยนทันที ไม่ต้องรอฐานข้อมูล
 */
const B = "animate-pulse rounded-lg bg-secondary";

export function PageSkeleton({ variant }: { variant: "detail" | "profile" | "grid" | "form" }) {
  return (
    <Shell>
      <div role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">กำลังโหลด…</span>
        {variant === "detail" && (
          <div className="glass overflow-hidden rounded-3xl">
            <div className="aspect-[16/7] animate-pulse bg-secondary" />
            <div className="space-y-3 p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 animate-pulse rounded-full bg-secondary" />
                <div className="space-y-2">
                  <div className={`${B} h-3.5 w-32`} />
                  <div className={`${B} h-3 w-20`} />
                </div>
              </div>
              <div className={`${B} h-7 w-3/4`} />
              <div className={`${B} h-40 w-full rounded-2xl`} />
              <div className={`${B} h-11 w-44 rounded-full`} />
            </div>
          </div>
        )}
        {variant === "profile" && (
          <>
            <div className="flex flex-col items-center gap-4 py-4 sm:flex-row sm:justify-center sm:gap-6">
              <div className="h-28 w-28 animate-pulse rounded-full bg-secondary" />
              <div className="flex flex-col items-center gap-2.5 sm:items-start">
                <div className={`${B} h-7 w-44`} />
                <div className={`${B} h-3.5 w-36`} />
                <div className={`${B} h-9 w-40 rounded-full`} />
              </div>
            </div>
            <Grid n={6} />
          </>
        )}
        {variant === "grid" && (
          <>
            <div className={`${B} mb-2 h-8 w-40`} />
            <div className={`${B} mb-6 h-4 w-72 max-w-full`} />
            <Grid n={9} />
          </>
        )}
        {variant === "form" && (
          <div className="glass space-y-4 rounded-3xl p-6">
            <div className={`${B} h-7 w-48`} />
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-2">
                <div className={`${B} h-3.5 w-24`} />
                <div className={`${B} h-11 w-full rounded-xl`} />
              </div>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}

function Grid({ n }: { n: number }) {
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="glass overflow-hidden rounded-2xl">
          <div className="aspect-[16/10] animate-pulse bg-secondary" />
          <div className="space-y-2.5 p-4">
            <div className={`${B} h-4 w-4/5`} />
            <div className={`${B} h-3 w-1/2`} />
          </div>
        </div>
      ))}
    </div>
  );
}
