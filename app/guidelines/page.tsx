import type { Metadata } from "next";
import { Ban, Eye } from "lucide-react";
import { Shell } from "@/components/shell";
import { Prose } from "@/components/prose";
import { PII_POLICY, POLICIES, TRUSTED_LINK_HOSTS } from "@/lib/moderation/kb";
import { TERMS_UPDATED_TH } from "@/lib/terms";

export const metadata: Metadata = { title: "แนวทางชุมชน", description: "กฎการโพสต์ของ ThaiPrompt และกฎหมายไทยที่ระบบคัดกรองใช้อ้างอิง" };

/** แสดง Knowledge Base ชุดเดียวกับที่ระบบคัดกรองใช้ — ผู้ใช้เห็นกฎเดียวกับที่ระบบตรวจ */
export default function GuidelinesPage() {
  const all = [...POLICIES, { ...PII_POLICY, examples: ["เลขบัตรประชาชน เบอร์โทร หรืออีเมลจริงของลูกค้าใน Prompt"] }];
  return (
    <Shell>
      <Prose title="แนวทางชุมชน ThaiPrompt" updated={TERMS_UPDATED_TH}>
        <p>ThaiPrompt คัดกรองเนื้อหา 2 ชั้น: (1) ระบบกฎจากฐานความรู้ด้านล่างซึ่งอ้างอิงกฎหมายไทย และ (2) AI ตรวจเนื้อหา (OpenAI Moderation) จากนั้นผู้ดูแลเป็นผู้ตัดสินขั้นสุดท้ายในกรณีที่ไม่ชัดเจน</p>
        <div className="flex flex-wrap gap-3 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/12 px-3 py-1 font-semibold text-destructive"><Ban className="h-4 w-4" /> ไม่เผยแพร่ — แก้ไขก่อนส่งใหม่</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 font-semibold text-gold"><Eye className="h-4 w-4" /> ผู้ดูแลตรวจก่อนเผยแพร่</span>
        </div>
        <div className="not-prose mt-4 grid gap-3">
          {all.map((p) => (
            <section key={p.code} className="rounded-2xl border border-border bg-background/40 p-4">
              <div className="flex flex-wrap items-center gap-2">
                {p.severity === "block" ? <Ban className="h-4 w-4 text-destructive" /> : <Eye className="h-4 w-4 text-gold" />}
                <h2 className="!mt-0 !text-base font-bold">{p.title}</h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
              <p className="mt-1.5 text-xs"><b>อ้างอิง:</b> {p.law}</p>
              {"examples" in p && p.examples?.length ? <p className="mt-1 text-xs text-muted-foreground"><b>ตัวอย่าง:</b> {p.examples.join(" · ")}</p> : null}
            </section>
          ))}
        </div>
        <h2>ลิงก์ส่วนเสริม</h2>
        <p>ลิงก์ต้องเป็น https:// และมาจากแหล่งทางการ เช่น {TRUSTED_LINK_HOSTS.slice(0, 5).join(", ")} ลิงก์จากเว็บอื่นหรือลิงก์ย่อจะถูกส่งให้ผู้ดูแลตรวจก่อน</p>
        <h2>หากพบเนื้อหาไม่เหมาะสม</h2>
        <p>กดไอคอนธงบนหน้าโพสต์เพื่อรายงาน ผู้ดูแลจะตรวจสอบ และผู้รายงานที่ถูกต้องจะได้รับ XP</p>
        <p className="rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">ข้อมูลกฎหมายในหน้านี้ใช้เป็นแนวทางในการคัดกรอง ไม่ใช่คำแนะนำทางกฎหมาย</p>
      </Prose>
    </Shell>
  );
}
