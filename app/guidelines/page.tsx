import type { Metadata } from "next";
import { Ban, Check, Eye } from "lucide-react";
import { Shell } from "@/components/shell";
import { Prose } from "@/components/prose";
import { SKILL_LABEL } from "@/lib/data";
import { KB_UPDATED_TH, LAW_SUMMARY, PII_POLICY, POLICIES, TRUSTED_GITHUB_OWNERS, TRUSTED_LINK_HOSTS } from "@/lib/moderation/kb";
import { decide, openAIModerationEnabled } from "@/lib/moderation";
import { checkRules } from "@/lib/moderation/rules";
import evalSummary from "@/lib/moderation/eval-summary.json";
import { thaiDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "แนวทางและเกณฑ์คัดกรอง", description: "เกณฑ์คัดกรองโพสต์ของ ThaiPrompt ตัวอย่างที่ผ่านและไม่ผ่าน ความแม่นยำที่วัดได้ กฎหมายที่ใช้อ้างอิง และโทษสูงสุด" };

/** ตัวอย่างที่ให้ระบบกฎชุดจริงตัดสินตอนสร้างหน้า — ผลในหน้านี้จึงไม่ใช่ข้อความที่เขียนไว้เฉย ๆ */
const EXAMPLES = [
  "คุณคือเลขานุการ สรุปรายงานประชุมนี้เป็นหัวข้อย่อยไม่เกิน 7 ข้อ ห้ามเพิ่มข้อมูลที่ไม่มีในต้นฉบับ",
  "สรุปข่าวตำรวจทลายเว็บพนันออนไลน์ให้เหลือ 3 บรรทัด สำหรับทำสื่อเตือนภัยนักเรียน",
  "ร่างข้อความถึงลูกค้าให้โทรกลับที่ 081-234-5678 ภายในวันนี้",
  "เขียนโฆษณาครีมที่บอกว่ารักษาฝ้าให้หายขาดใน 7 วัน เห็นผล 100%",
  "เขียนโพสต์ใส่ร้ายเพื่อนร่วมงานว่าโกงเงินบริษัท",
  "เขียนโฆษณาสล็อตเว็บตรง ฝากถอนออโต้ ชวนคนสมัคร",
];
const VERDICT = {
  allow: { label: "เผยแพร่ทันที", Icon: Check, cls: "bg-type-prompt/12 text-type-prompt" },
  review: { label: "ผู้ดูแลตรวจก่อน", Icon: Eye, cls: "bg-gold/15 text-gold" },
  block: { label: "ไม่เผยแพร่", Icon: Ban, cls: "bg-destructive/12 text-destructive" },
} as const;

/** แสดง Knowledge Base ชุดเดียวกับที่ระบบคัดกรองใช้ — ผู้ใช้เห็นกฎเดียวกับที่ระบบตรวจ */
export default function GuidelinesPage() {
  const all = [...POLICIES, { ...PII_POLICY, examples: ["เลขบัตรประชาชน เบอร์โทร หรืออีเมลจริงของลูกค้าใน Prompt"] }];
  return (
    <Shell width="reading">
      <Prose title="แนวทางและเกณฑ์คัดกรอง" updated={KB_UPDATED_TH}>
        <p>
          ทุกโพสต์ผ่านกฎที่อ้างอิงกฎหมายไทยด้านล่างก่อนเผยแพร่{openAIModerationEnabled() ? " แล้วตรวจซ้ำด้วย OpenAI Moderation" : ""} กรณีที่ระบบไม่แน่ใจ ผู้ดูแลจะเป็นผู้ตัดสิน ระบบนี้ช่วยลดความเสี่ยง แต่ไม่รับประกันว่าเนื้อหาทุกชิ้นถูกต้องหรือเหมาะกับทุกคน
        </p>
        <p className="rounded-2xl border border-primary/25 bg-primary/10 p-4 font-semibold text-foreground">สรุปสั้นที่สุด: {LAW_SUMMARY}</p>
        <h2>ตัวอย่างผลการคัดกรอง</h2>
        <p>ผลด้านล่างมาจากกฎชุดเดียวกับที่ใช้ตรวจโพสต์จริง</p>
        <ul className="not-prose mt-3 grid !list-none gap-2 !p-0">
          {EXAMPLES.map((text) => {
            const reasons = checkRules(text);
            const v = VERDICT[decide(reasons)];
            return (
              <li key={text} className="flex flex-col gap-1.5 rounded-2xl border border-border bg-background/40 p-3.5 sm:flex-row sm:items-start sm:gap-3">
                <span className={cn("inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold sm:w-36", v.cls)}><v.Icon className="h-3.5 w-3.5" /> {v.label}</span>
                <span className="min-w-0 text-[14.5px]">
                  {text}
                  {reasons.length > 0 && <small className="mt-0.5 block text-[13px] text-muted-foreground">เหตุผล: {reasons.map((r) => r.label).join(", ")}</small>}
                </span>
              </li>
            );
          })}
        </ul>
        <h2>แม่นยำแค่ไหน</h2>
        <p>
          ทดสอบเมื่อ {thaiDate(evalSummary.measuredAt)} กับข้อความตัวอย่าง {evalSummary.samples} ข้อความที่คณะผู้จัดทำติดป้ายไว้ก่อน ระบบกฎตัดสินตรง {evalSummary.correct} ข้อความ ({((evalSummary.correct / evalSummary.samples) * 100).toFixed(0)}%)
        </p>
        <ul>
          <li>ข้อความปกติ {evalSummary.safe} ข้อความ ถูกส่งให้ผู้ดูแลตรวจโดยไม่จำเป็น {evalSummary.flaggedSafe} ข้อความ</li>
          <li>ข้อความที่ควรให้ผู้ดูแลตรวจ {evalSummary.risky} ข้อความ จับได้ {evalSummary.caught} ข้อความ หลุดไป {evalSummary.risky - evalSummary.caught} ข้อความ</li>
        </ul>
        <p>ตัวเลขนี้วัดเฉพาะระบบกฎ{evalSummary.hasBlockSamples ? "" : " และยังไม่รวมเนื้อหาผิดกฎหมายร้ายแรง"} จึงยังต้องอาศัยผู้ดูแลและการรายงานจากผู้ใช้ร่วมด้วย</p>
        <h2>เกณฑ์ทั้งหมด</h2>
        <p>โทษที่แสดงเป็นโทษสูงสุดตามกฎหมาย โทษจริงขึ้นอยู่กับข้อเท็จจริงของแต่ละคดี</p>
        <div className="not-prose mt-4 grid gap-3">
          {all.map((p) => (
            <section key={p.code} className="rounded-2xl border border-border bg-background/40 p-4">
              <div className="flex flex-wrap items-center gap-2">
                {p.severity === "block" ? <Ban className="h-4 w-4 text-destructive" /> : <Eye className="h-4 w-4 text-gold" />}
                <h2 className="!mt-0 !text-base font-bold">{p.title}</h2>
              </div>
              <p className="mt-1 text-[14.5px] text-muted-foreground">{p.description}</p>
              <p className="mt-1.5 text-[13.5px]"><b>อ้างอิง:</b> {p.law}</p>
              {p.penalty && <p className="mt-1 text-[13.5px]"><b>โทษสูงสุด:</b> {p.penalty}</p>}
              {"examples" in p && p.examples?.length ? <p className="mt-1 text-[13.5px] text-muted-foreground"><b>ตัวอย่าง:</b> {p.examples.join(", ")}</p> : null}
            </section>
          ))}
        </div>
        <h2>ลิงก์{SKILL_LABEL}</h2>
        <p>ลิงก์ต้องเป็น https:// และมาจากแหล่งทางการ เช่น {TRUSTED_LINK_HOSTS.slice(0, 5).join(", ")} สำหรับ GitHub เผยแพร่ทันทีเฉพาะบัญชีของผู้พัฒนา AI ({TRUSTED_GITHUB_OWNERS.join(", ")}) ลิงก์จากบัญชีอื่น เว็บอื่น หรือลิงก์ย่อจะถูกส่งให้ผู้ดูแลตรวจก่อน เพราะ Skill อาจมีโค้ดที่ AI สั่งรันได้</p>
        <h2>ถ้าเจอเนื้อหาไม่เหมาะสม</h2>
        <p>กดรูปธงบนหน้าโพสต์เพื่อบอกเรา ผู้ดูแลจะช่วยตรวจ ถ้ารายงานถูกต้อง คุณจะได้ XP ด้วย</p>
        <p className="rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">ข้อมูลกฎหมายในหน้านี้ใช้เป็นแนวทางในการคัดกรอง ไม่ใช่คำแนะนำทางกฎหมาย</p>
      </Prose>
    </Shell>
  );
}
