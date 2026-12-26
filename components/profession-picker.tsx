"use client";

import { usePathname, useRouter } from "next/navigation";
import { Check, LayoutGrid } from "lucide-react";
import { PROFESSIONS, professionById } from "@/lib/professions";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { Carousel } from "@/components/ui/carousel";
import { ProfessionIcon } from "@/components/profession-icon";

/** Popup เลือกหมวด Prompt ตามอาชีพ — จุดเด่นของ ThaiPrompt (ปัด/ลากเลื่อนไอคอนได้) */
export function ProfessionPicker() {
  const { pickerOpen, closePicker, profession, setProfession } = useApp();
  const router = useRouter();
  const pathname = usePathname();

  const choose = (id: string | null) => {
    setProfession(id);
    closePicker();
    if (pathname !== "/") router.push("/#feed");
    else setTimeout(() => document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  // แบ่งเป็นหน้า หน้าละ 6 อาชีพ (2 แถว x 3) เพื่อให้ปัดทีละหน้าได้บนมือถือ
  const pages: (typeof PROFESSIONS)[] = [];
  for (let i = 0; i < PROFESSIONS.length; i += 6) pages.push(PROFESSIONS.slice(i, i + 6));
  const current = professionById(profession);

  return (
    <Modal
      open={pickerOpen}
      onClose={closePicker}
      title="คุณทำงานอะไร"
      description="เลือกอาชีพ แล้วเราจะหยิบ Prompt ที่เข้ากับงานของคุณมาให้ ถ้าไม่ตรงกับกลุ่มไหน มี “อาชีพอื่นๆ” อยู่หน้าสุดท้าย"
      className="max-w-2xl"
    >
      {/* หน้าสุดท้ายมีอาชีพน้อย: จัดชิดบนและให้ทุกการ์ดสูงเท่ากันทุกหน้า (ไม่ยืดตามความสูงของแถว) */}
      <Carousel label="รายการอาชีพ" dots rowClassName="items-start gap-0 pb-1 [scroll-padding-inline:0]">
        {pages.map((page, i) => (
          <div key={i} className="grid w-full shrink-0 auto-rows-[9.5rem] grid-cols-2 content-start gap-2.5 px-0.5 sm:grid-cols-3">
            {page.map((p) => {
              const on = profession === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choose(p.id)}
                  aria-pressed={on}
                  className={cn(
                    "group relative flex h-full flex-col items-center gap-2 overflow-hidden rounded-2xl border p-3.5 text-center transition-all hover:-translate-y-0.5",
                    on ? "border-primary bg-primary/10 ring-2 ring-primary/30" : "border-border bg-background/50 hover:border-primary/50",
                  )}
                >
                  {on && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-primary" />}
                  <ProfessionIcon p={p} size={58} className="transition-transform group-hover:scale-105" />
                  <b className="line-clamp-2 text-[14px] leading-tight">{p.label}</b>
                  <small className="line-clamp-1 text-[12.5px] text-muted-foreground">{p.desc}</small>
                </button>
              );
            })}
          </div>
        ))}
      </Carousel>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <p className="text-[13.5px] text-muted-foreground">
          {current ? <>กำลังแสดง Prompt สำหรับ <b className="text-foreground">{current.label}</b></> : "ยังไม่ได้เลือกอาชีพ"}
        </p>
        <button type="button" onClick={() => choose(null)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold hover:border-primary/60">
          <LayoutGrid className="h-4 w-4" /> ดูทุกอาชีพ
        </button>
      </div>
    </Modal>
  );
}

/** แถบอาชีพแบบเลื่อนได้บนหน้าแรก */
export function ProfessionStrip() {
  const { profession, setProfession, openPicker } = useApp();
  return (
    // จอกว้าง: หัวข้ออยู่ข้างแถวไอคอนแทนอยู่ด้านบน รายการโพสต์จึงขึ้นมาให้เห็นเร็วขึ้นหนึ่งแถว
    <section aria-labelledby="prof-h" className="mb-4 lg:flex lg:items-center lg:gap-5">
      <div className="mb-2 flex items-center justify-between gap-3 lg:mb-0 lg:w-[118px] lg:shrink-0 lg:flex-col lg:items-start lg:gap-1">
        <h2 id="prof-h" className="text-[15px] font-bold leading-snug">เลือกตามอาชีพ<span className="lg:block">ของคุณ</span></h2>
        <button type="button" onClick={openPicker} className="-my-1.5 min-h-8 shrink-0 text-sm font-semibold text-primary hover:underline lg:my-0 lg:min-h-6">
          ดูทุกอาชีพ
        </button>
      </div>
      <Carousel label="เลือกอาชีพ" className="min-w-0 lg:flex-1" rowClassName="-mx-1 px-1 py-1">
        <button
          type="button"
          onClick={() => setProfession(null)}
          aria-pressed={!profession}
          className={cn("flex w-[78px] shrink-0 flex-col items-center gap-1 rounded-2xl p-1.5 text-center transition-colors", !profession ? "bg-primary/10 ring-1 ring-primary/40" : "hover:bg-secondary")}
        >
          <span className="grid h-11 w-11 place-items-center rounded-[28%] border border-dashed border-border bg-background/60">
            <LayoutGrid className="h-5 w-5 text-muted-foreground" />
          </span>
          <span className="text-[12.5px] font-semibold leading-tight">ทั้งหมด</span>
        </button>
        {PROFESSIONS.map((p) => {
          const on = profession === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={(e) => {
                setProfession(on ? null : p.id);
                e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
              }}
              aria-pressed={on}
              className={cn("flex w-[78px] shrink-0 flex-col items-center gap-1 rounded-2xl p-1.5 text-center transition-colors", on ? "bg-primary/10 ring-1 ring-primary/40" : "hover:bg-secondary")}
            >
              <ProfessionIcon p={p} size={44} />
              <span className="line-clamp-2 text-[12.5px] font-semibold leading-tight">{p.short}</span>
            </button>
          );
        })}
      </Carousel>
    </section>
  );
}
