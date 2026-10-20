import type { ReactNode } from "react";

/** กรอบเอกสารยาว (เงื่อนไข / นโยบาย / แนวทาง) อ่านง่ายทั้งสองธีม */
export function Prose({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <article className="glass mx-auto max-w-3xl rounded-3xl p-6 sm:p-10">
      <h1 className="font-display text-[clamp(26px,4vw,36px)] font-bold tracking-tight">{title}</h1>
      {updated && <p className="mt-1 text-sm text-muted-foreground">ปรับปรุงล่าสุด {updated}</p>}
      <div className="mt-6 space-y-4 text-[15px] leading-7 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ol>li]:list-decimal [&_a]:font-semibold [&_a]:text-primary [&_strong]:text-foreground text-foreground/85">
        {children}
      </div>
    </article>
  );
}
