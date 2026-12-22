"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Minus, X } from "lucide-react";
import { ETHICS, PRACTICE_TASKS } from "@/lib/data";
import { evaluateRubric, type RubricResult } from "@/lib/practice";
import { apiFetch } from "@/lib/client/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";


const card = "glass rounded-3xl p-5 sm:p-7 mb-5";

export function Practice() {
  const { me, user, refreshMe, toast } = useApp();
  const passed = new Set(me?.practice.filter((p) => p.passed).map((p) => p.taskId));
  const solved = PRACTICE_TASKS.filter((t) => passed.has(t.id)).length;
  const [taskIdx, setTaskIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [res, setRes] = useState<RubricResult | null>(null);
  const [showExample, setShowExample] = useState(false);
  const [eIdx, setEIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const task = PRACTICE_TASKS[taskIdx];
  const e = ETHICS[eIdx];

  const openTask = (i: number) => {
    setTaskIdx(i);
    setAnswer("");
    setRes(null);
    setShowExample(false);
  };

  const submit = async () => {
    if (answer.trim().length < 10) return toast("เขียน Prompt ให้ยาวกว่านี้อีกหน่อยก่อนตรวจ");
    const r = evaluateRubric(answer, task.rubric);
    setRes(r);
    if (!user) {
      if (r.every((x) => x.pass)) toast("ผ่านครบทุกองค์ประกอบ! เข้าสู่ระบบเพื่อเก็บความคืบหน้าและรับ XP");
      return;
    }
    try {
      const s = await apiFetch<{ passed: boolean; xp: number }>("/api/practice", { body: { kind: "task", taskId: task.id, answer } });
      if (s.xp) toast(`ยอดเยี่ยม! ได้รับ ${s.xp} XP`);
      void refreshMe();
    } catch {}
  };

  const pickEthics = async (i: number) => {
    setPicked(i);
    if (!user) return;
    try {
      const r = await apiFetch<{ xp: number }>("/api/practice", { body: { kind: "ethics", index: eIdx, choice: i } });
      if (r.xp) {
        toast(`ตอบถูก ได้รับ ${r.xp} XP`);
        void refreshMe();
      }
    } catch {}
  };

  return (
    <>
      <div className="relative mb-5 overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/15 via-card/60 to-accent/15 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-primary/20 blur-3xl" />
        <h1 className="relative font-display text-[clamp(26px,4vw,38px)] font-bold tracking-tight">โหมดฝึกซ้อม</h1>
        <p className="relative mt-1.5 max-w-2xl text-[15px] text-muted-foreground">
          ฝึกเขียน Prompt ทีละโจทย์ ระบบจะบอกว่ายังขาดองค์ประกอบใด แล้วเปิดตัวอย่างให้เทียบ ใช้ได้ทันทีโดยไม่ต้องล็อกอิน
        </p>
        <p className="relative mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
          {user ? <span>ผ่านแล้ว <b className="text-primary">{solved}</b> จาก {PRACTICE_TASKS.length} โจทย์</span> : <span className="text-muted-foreground">เข้าสู่ระบบถ้าต้องการบันทึกความคืบหน้าและรับ XP</span>}
          <a href="#ethics" className="font-semibold text-primary hover:underline">ไปแบบฝึกจริยธรรม {ETHICS.length} ข้อ</a>
          <Link href="/rewards" className="font-semibold text-primary hover:underline">ดูวิธีรับ XP</Link>
        </p>
      </div>

      <section className={card}>
        <div role="group" aria-label="เลือกโจทย์" className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {PRACTICE_TASKS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => openTask(i)}
              aria-pressed={i === taskIdx}
              className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold", i === taskIdx ? "border-primary bg-primary/12 text-primary" : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground")}
            >
              {passed.has(t.id) && <Check className="h-3.5 w-3.5" aria-label="ผ่านแล้ว" />}
              {i + 1}. {t.topic}
            </button>
          ))}
        </div>
        <p className="mb-1 text-[13px] font-semibold text-primary">โจทย์ที่ {taskIdx + 1} จาก {PRACTICE_TASKS.length} · ระดับ{task.level} · {task.rubric.length} องค์ประกอบ</p>
        <p className="mb-4 text-lg font-semibold leading-snug">{task.brief}</p>
        <textarea
          value={answer}
          onChange={(ev) => setAnswer(ev.target.value)}
          placeholder="เขียน Prompt ของคุณที่นี่…"
          aria-label="เขียน Prompt สำหรับโจทย์นี้"
          className="min-h-[130px] w-full resize-y rounded-2xl border border-border bg-background/60 px-4 py-3 text-[15px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button onClick={submit}>ตรวจ Prompt ของฉัน</Button>
          {res && (
            <Button variant="outline" onClick={() => openTask((taskIdx + 1) % PRACTICE_TASKS.length)}>
              โจทย์ถัดไป →
            </Button>
          )}
          <span className="text-[12.5px] text-muted-foreground">ตรวจจากคำสำคัญและรูปแบบประโยค อาจพลาดได้ และไม่ได้ตัดสินว่าเนื้อหาถูกหรือผิด</span>
        </div>

        {res && (
          <div className="mt-6">
            <div className="mb-3 flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold text-gradient">{res.filter((r) => r.pass).length}/{res.length}</span>
              <span className="text-sm text-muted-foreground">องค์ประกอบที่ครบ</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {res.map((r) => (
                <div key={r.key} className={cn("flex gap-3 rounded-2xl border p-3.5", r.pass ? "border-type-prompt/40 bg-type-prompt/10" : "border-border bg-background/40")}>
                  <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", r.pass ? "bg-type-prompt text-background" : "bg-secondary text-muted-foreground")}>
                    {r.pass ? <Check className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                  </span>
                  <div><b className="text-sm">{r.label}</b><p className="text-[13px] text-muted-foreground">{r.pass ? "พบในข้อความของคุณแล้ว" : r.hint}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl bg-secondary/60 p-4 text-[14px] text-muted-foreground">
              {res.every((r) => r.pass)
                ? "ครบทุกองค์ประกอบแล้ว ขั้นถัดไปคือลองนำไปใช้จริงแล้วดูว่าต้องเพิ่มข้อจำกัดอะไรอีก — Prompt ที่ดีมักเกิดจากการปรับสองถึงสามรอบ"
                : "ลองเพิ่มส่วนที่ยังขาดแล้วกดตรวจอีกครั้ง องค์ประกอบที่คนลืมบ่อยที่สุดคือ \"ข้อจำกัด\" ซึ่งเป็นตัวช่วยลดการที่ AI แต่งข้อมูลเพิ่ม"}
            </div>
            <div className="mt-4">
              <Button variant="outline" size="sm" aria-expanded={showExample} onClick={() => setShowExample((v) => !v)}>{showExample ? "ซ่อนตัวอย่าง" : "ดูตัวอย่าง Prompt ที่ครบองค์ประกอบ"}</Button>
              {showExample && (
                <pre className="mt-3 whitespace-pre-wrap break-words rounded-2xl border border-border bg-background/60 p-4 font-sans text-[14.5px] leading-7">{task.example}</pre>
              )}
            </div>
          </div>
        )}
      </section>

      <section id="ethics" className={cn(card, "scroll-mt-24")}>
        <p className="mb-2 text-[13px] font-semibold text-type-ai">แบบฝึกด้านจริยธรรม {eIdx + 1} จาก {ETHICS.length}</p>
        <span className="mb-2 inline-block rounded-full bg-type-ai/12 px-2.5 py-0.5 text-xs font-bold text-type-ai">{e.risk}</span>
        <p className="mb-4 text-[16px] font-semibold leading-snug">{e.q}</p>
        <div className="space-y-2.5">
          {e.opts.map((o, i) => {
            const done = picked !== null;
            return (
              <button
                key={o.t}
                disabled={done}
                onClick={() => void pickEthics(i)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-[14.5px] transition-colors",
                  !done && "border-border hover:border-primary/60 hover:bg-primary/5",
                  done && o.ok && "border-type-prompt bg-type-prompt/10",
                  done && !o.ok && i === picked && "border-destructive bg-destructive/10",
                  done && !o.ok && i !== picked && "border-border opacity-60",
                )}
              >
                <span className="mt-0.5 w-4 shrink-0">{done && (o.ok ? <Check className="h-4 w-4 text-type-prompt" /> : i === picked ? <X className="h-4 w-4 text-destructive" /> : null)}</span>
                {o.t}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <>
            <div className="mt-4 rounded-2xl bg-secondary/60 p-4 text-[14px] text-muted-foreground">{e.why}</div>
            <div className="mt-4"><Button variant="outline" onClick={() => { setEIdx((eIdx + 1) % ETHICS.length); setPicked(null); }}>ข้อถัดไป →</Button></div>
          </>
        )}
      </section>
    </>
  );
}
