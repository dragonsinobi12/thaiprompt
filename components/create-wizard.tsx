"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, Bot, Check, CheckCircle2, Clock, ImagePlus, Loader2, Minus, Plus, Puzzle, ShieldCheck, Sparkles, Wand2, X } from "lucide-react";
import { SKILL_LABEL, CATEGORIES, TAGS_AI, TITLE_MAX, TITLE_WARN, type PostView } from "@/lib/data";
import type { ModerationResult } from "@/lib/db/schema";
import { PROFESSIONS } from "@/lib/professions";
import { evaluateRubric, GENERIC_RUBRIC } from "@/lib/practice";
import { apiFetch, ClientApiError } from "@/lib/client/api";
import { IMAGE_ACCEPT, IMAGE_MAX_SOURCE, shrinkImage } from "@/lib/client/image";
import { postInput } from "@/lib/validation";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PostCover } from "@/components/post-cover";
import { ProfessionIcon } from "@/components/profession-icon";
import { TYPE_META } from "@/components/type-meta";

type Type = "prompt" | "extension" | "ai";
interface Draft {
  type: Type;
  title: string;
  body: string;
  category: string;
  aiTag: string;
  professions: string[];
  link: string;
  pros: string[];
  cons: string[];
  steps: string[];
  difficulty: number;
  image: string | null;
  uploadId: string | null;
}

const EMPTY: Draft = { type: "prompt", title: "", body: "", category: "", aiTag: "", professions: [], link: "", pros: [""], cons: [""], steps: [""], difficulty: 1, image: null, uploadId: null };
const DRAFT_KEY = "tp_draft_v1";

const TEMPLATES: { label: string; type: Type; category: string; aiTag: string; title: string; body: string }[] = [
  { label: "สรุปเอกสาร", type: "prompt", category: "งาน/เอกสาร", aiTag: "ChatGPT", title: "สรุป[ชนิดเอกสาร]ให้อ่านง่าย", body: "คุณคือ[บทบาท เช่น ผู้ช่วยสรุปเอกสารมืออาชีพ]\n\nช่วยสรุปเนื้อหาต่อไปนี้ให้เหลือ [จำนวน] บรรทัด สำหรับ[กลุ่มผู้อ่าน]\n- เน้นใจความสำคัญและตัวเลข\n- ถ้าข้อมูลไม่ชัดเจน ให้เขียนว่า \"ไม่ระบุ\" ห้ามเดา\n\nเนื้อหา:\n\"\"\"\n[วางเนื้อหา]\n\"\"\"" },
  { label: "เขียนคอนเทนต์", type: "prompt", category: "การตลาด", aiTag: "ChatGPT", title: "แคปชัน[สินค้า/หัวข้อ] [จำนวน] แบบ", body: "คุณคือนักเขียนคอนเทนต์ที่เข้าใจ[กลุ่มเป้าหมาย]\n\nหัวข้อ: [หัวข้อ]\nจุดเด่น: [จุดเด่น]\n\nเขียน [จำนวน] แบบ แต่ละแบบไม่เกิน [จำนวน] บรรทัด\nห้ามอ้างข้อมูลที่ไม่มีหลักฐาน" },
  { label: "สร้างภาพ", type: "prompt", category: "รูปภาพ", aiTag: "Midjourney", title: "ภาพ[หัวข้อ] สไตล์[สไตล์]", body: "[subject], [style], [lighting], [color palette], [composition] --ar 3:2 --no text" },
  { label: "ช่วยเขียนโค้ด", type: "prompt", category: "เขียนโค้ด", aiTag: "Claude", title: "[งาน] ด้วย [ภาษา/เฟรมเวิร์ก]", body: "คุณคือนักพัฒนาอาวุโสด้าน[ภาษา]\n\nบริบท: [อธิบายโปรเจกต์]\nงาน: [สิ่งที่ต้องการ]\n\nตอบเป็น: 1) แนวทางสั้น ๆ 2) โค้ดที่ใช้ได้จริง 3) วิธีทดสอบ\nห้ามเพิ่มไลบรารีใหม่ถ้าไม่จำเป็น" },
];

const SNIPPETS: { label: string; text: string }[] = [
  { label: "บทบาท", text: "คุณคือ[บทบาท]\n" },
  { label: "บริบท", text: "\nบริบท: [ข้อมูลที่ AI ต้องรู้]\n" },
  { label: "รูปแบบ", text: "\nตอบเป็น [จำนวน] ข้อ ไม่เกิน [จำนวน] บรรทัด\n" },
  { label: "ข้อจำกัด", text: "\nห้าม[สิ่งที่ไม่ต้องการ] ถ้าข้อมูลไม่พอให้ถามกลับก่อน\n" },
  { label: "ช่องให้เติม [ ]", text: "[ใส่ข้อมูลของคุณ]" },
  { label: 'ตัวคั่น """', text: '\n"""\n[วางเนื้อหา]\n"""\n' },
];

const STEPS = ["ประเภท", "เนื้อหา", "รายละเอียด", "ตรวจทาน"];
const field = "w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-[15px] outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30";
const chip = "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors";

function fromPost(p: PostView): Draft {
  return {
    type: p.type,
    title: p.title,
    body: p.body,
    category: p.cat,
    aiTag: p.ai,
    professions: p.professions,
    link: p.link ?? "",
    pros: p.pros.length ? p.pros : [""],
    cons: p.cons.length ? p.cons : [""],
    steps: p.steps.length ? p.steps : [""],
    difficulty: p.difficulty ?? 1,
    image: p.image,
    uploadId: null,
  };
}

function payload(d: Draft) {
  const base = { type: d.type, title: d.title, body: d.body, category: d.category, aiTag: d.aiTag, professions: d.professions, uploadId: d.uploadId };
  return d.type === "extension" ? { ...base, link: d.link, pros: d.pros, cons: d.cons, steps: d.steps, difficulty: d.difficulty } : base;
}

/** ตรวจเฉพาะฟิลด์ของขั้นนั้น เพื่อบอกข้อผิดพลาดที่ตรงจุด */
function stepError(step: number, d: Draft): string | null {
  const r = postInput.safeParse(payload(d));
  if (r.success) return null;
  const fieldsByStep: Record<number, string[]> = {
    1: ["title", "body", "link", "pros", "cons", "steps", "difficulty"],
    2: ["category", "aiTag", "professions", "uploadId"],
  };
  const want = step >= 3 ? null : fieldsByStep[step] ?? [];
  const issue = r.error.issues.find((i) => !want || want.includes(String(i.path[0])));
  return issue?.message ?? null;
}

export function CreateWizard({ isAdmin, existing }: { isAdmin: boolean; existing: PostView | null }) {
  const router = useRouter();
  const { toast } = useApp();
  const editing = !!existing;
  const [d, setD] = useState<Draft>(existing ? fromPost(existing) : EMPTY);
  const [step, setStep] = useState(existing ? 1 : 0);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [published, setPublished] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [blocked, setBlocked] = useState<ModerationResult | null>(null);
  const [done, setDone] = useState<{ id: string; status: string; moderation: ModerationResult } | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const restored = useRef(false);

  /* กู้คืน/บันทึกฉบับร่างอัตโนมัติ (เฉพาะโพสต์ใหม่) */
  useEffect(() => {
    if (editing || restored.current) return;
    restored.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const saved = { ...EMPTY, ...JSON.parse(raw) } as Draft;
        if (saved.title || saved.body) {
          setD(saved);
          toast("กู้คืนฉบับร่างล่าสุดแล้ว");
        }
      }
    } catch {}
  }, [editing, toast]);
  useEffect(() => {
    if (editing || done) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [d, editing, done]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErr(null);
  };

  const rubric = useMemo(() => evaluateRubric(d.body, GENERIC_RUBRIC), [d.body]);
  const score = rubric.filter((r) => r.pass).length;

  const insert = (text: string) => {
    const el = bodyRef.current;
    if (!el) return set("body", d.body + text);
    const s = el.selectionStart ?? d.body.length;
    const e = el.selectionEnd ?? s;
    const next = d.body.slice(0, s) + text + d.body.slice(e);
    set("body", next);
    requestAnimationFrame(() => {
      el.focus();
      const bracket = text.indexOf("[");
      if (bracket >= 0) {
        const close = text.indexOf("]", bracket);
        el.setSelectionRange(s + bracket, s + close + 1);
      } else el.setSelectionRange(s + text.length, s + text.length);
    });
  };

  const pick = async (file?: File | null) => {
    if (!file) return;
    if (!IMAGE_ACCEPT.includes(file.type)) return setErr("รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP");
    if (file.size > IMAGE_MAX_SOURCE) return setErr("ไฟล์ใหญ่เกิน 15 MB");
    setImgBusy(true);
    setErr(null);
    try {
      const blob = await shrinkImage(file);
      const r = await apiFetch<{ id: string; url: string; review: boolean }>("/api/upload", { method: "POST", raw: blob });
      setD((x) => ({ ...x, image: r.url, uploadId: r.id }));
      if (r.review) toast("รูปนี้จะถูกส่งให้ผู้ดูแลตรวจร่วมกับโพสต์");
    } catch (e) {
      setErr(e instanceof ClientApiError ? e.message : "อัปโหลดรูปไม่สำเร็จ ลองไฟล์อื่น");
    } finally {
      setImgBusy(false);
    }
  };

  const next = () => {
    const e = step > 0 ? stepError(step, d) : null;
    if (e) return setErr(e);
    setErr(null);
    setStep((s) => Math.min(3, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitting = useRef(false);
  const submit = async () => {
    // กันกดซ้ำ: ref ทำงานทันทีแม้ state ยังไม่อัปเดต (กันการกดรัว ๆ ก่อนปุ่มถูกปิด)
    if (submitting.current) return;
    const e = stepError(3, d);
    if (e) return setErr(e);
    submitting.current = true;
    setBusy(true);
    setBlocked(null);
    try {
      const r = await apiFetch<{ id: string; status: string; moderation: ModerationResult }>(editing ? `/api/posts/${existing!.id}` : "/api/posts", {
        method: editing ? "PUT" : "POST",
        body: payload(d),
        quiet: true,
      });
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
      if (r.status === "published") {
        // สำเร็จแล้ว: ล็อกปุ่มไว้ตลอดระหว่างเปลี่ยนหน้า (ไม่ปลด busy) เพื่อไม่ให้กดเผยแพร่ซ้ำ
        setPublished(true);
        toast(editing ? "บันทึกการแก้ไขแล้ว" : "เผยแพร่โพสต์แล้ว 🎉 ได้รับ XP");
        router.replace(`/post/${r.id}`);
        router.refresh();
        return;
      }
      setDone(r);
      submitting.current = false;
      setBusy(false);
    } catch (e) {
      submitting.current = false;
      setBusy(false);
      if (e instanceof ClientApiError && e.code === "blocked") {
        setBlocked((e.data?.moderation as ModerationResult) ?? null);
        setErr(e.message);
        setStep(1);
      } else if (e instanceof ClientApiError && e.status === 401) {
        router.push("/login?callbackUrl=/create");
      } else setErr(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    }
  };

  if (done) {
    return (
      <div className="glass mx-auto max-w-xl rounded-3xl p-7 text-center">
        <Clock className="mx-auto mb-3 h-10 w-10 text-gold" />
        <h1 className="font-display text-2xl font-bold">ส่งให้ผู้ดูแลตรวจแล้ว</h1>
        <p className="mt-2 text-sm text-muted-foreground">ระบบคัดกรองพบประเด็นที่ควรให้คนตรวจก่อนเผยแพร่ เมื่อผ่านแล้วโพสต์จะแสดงในฟีดและคุณจะได้รับ XP</p>
        <ul className="mx-auto mt-4 max-w-md space-y-1.5 text-left text-sm">
          {done.moderation.reasons.map((r, i) => (
            <li key={i} className="flex gap-2 rounded-xl bg-secondary/60 px-3 py-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span>{r.label}{r.law && <small className="block text-muted-foreground">{r.law}</small>}</span></li>
          ))}
        </ul>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="outline" onClick={() => router.push(`/post/${done.id}`)}>ดูโพสต์ของฉัน</Button>
          <Button onClick={() => { setDone(null); setD(EMPTY); setStep(0); }}>สร้างโพสต์ใหม่</Button>
        </div>
      </div>
    );
  }

  const meta = TYPE_META[d.type];
  const preview = { ...d, cat: d.category || "งาน/เอกสาร", ai: d.aiTag || "AI", title: d.title || "ชื่อโพสต์จะแสดงที่นี่" };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[clamp(26px,4vw,36px)] font-bold tracking-tight">{editing ? "แก้ไขโพสต์" : "สร้างโพสต์"}</h1>
          <p className="text-sm text-muted-foreground">{editing ? "การแก้ไขจะผ่านการคัดกรองอีกครั้งก่อนแสดงผล" : "4 ขั้นตอนสั้น ๆ — ระบบบันทึกฉบับร่างให้อัตโนมัติ"}</p>
        </div>
        {!editing && (d.title || d.body) && (
          <button onClick={() => { setD(EMPTY); setStep(0); try { localStorage.removeItem(DRAFT_KEY); } catch {} }} className="text-sm text-muted-foreground hover:text-destructive">
            ล้างฉบับร่าง
          </button>
        )}
      </div>

      {/* stepper */}
      <ol className="mb-6 grid grid-cols-4 gap-2" aria-label="ขั้นตอน">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              disabled={i > step || (editing && i === 0)}
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className={cn("flex w-full flex-col gap-1.5 text-left disabled:cursor-default", i <= step ? "text-foreground" : "text-muted-foreground")}
            >
              <span className={cn("h-1.5 rounded-full", i < step ? "bg-primary" : i === step ? "bg-gradient-to-r from-primary to-accent" : "bg-border")} />
              <span className="text-[12.5px] font-semibold">
                <span className="hidden sm:inline">{i + 1}. </span>{s}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {/* ---------- ขั้น 1: ประเภท ---------- */}
          {step === 0 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {([
                  ["prompt", Sparkles, "Prompt", "ข้อความคำสั่งที่คนอื่นคัดลอกไปใช้กับ AI ได้ทันที"],
                  ["extension", Puzzle, SKILL_LABEL, "แนะนำ Skill ที่ติดตั้งให้ AI เช่น Claude หรือ ChatGPT พร้อมวิธีติดตั้ง"],
                  ...(isAdmin ? [["ai", Bot, "เคล็ดลับ AI", "เทคนิคการใช้ AI (เฉพาะผู้ดูแล)"] as const] : []),
                ] as const).map(([k, Icon, l, desc]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={d.type === k}
                    onClick={() => set("type", k)}
                    className={cn("glass flex items-start gap-3 rounded-2xl p-4 text-left transition-all hover:-translate-y-0.5", d.type === k ? "border-primary ring-2 ring-primary/30" : "hover:border-primary/40")}
                  >
                    <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", d.type === k ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}><Icon className="h-5 w-5" /></span>
                    <span><b className="block">{l}</b><small className="text-[13px] text-muted-foreground">{desc}</small></span>
                  </button>
                ))}
              </div>
              {d.type === "prompt" && (
                <div className="glass rounded-2xl p-4">
                  <p className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold"><Wand2 className="h-4 w-4 text-primary" /> เริ่มจากเทมเพลต (ไม่บังคับ)</p>
                  <div className="flex flex-wrap gap-2">
                    {TEMPLATES.map((t) => (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => {
                          setD((x) => ({ ...x, type: t.type, title: t.title, body: t.body, category: t.category, aiTag: t.aiTag }));
                          setStep(1);
                        }}
                        className={cn(chip, "border-border hover:border-primary/60 hover:text-primary")}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">เทมเพลตจะใส่โครง Prompt ที่ดีให้ — แก้ข้อความใน [ ] ให้เป็นของคุณ</p>
                </div>
              )}
            </>
          )}

          {/* ---------- ขั้น 2: เนื้อหา ---------- */}
          {step === 1 && (
            <>
              {blocked && (
                <div role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
                  <b className="mb-1 flex items-center gap-1.5 text-destructive"><AlertTriangle className="h-4 w-4" /> ไม่ผ่านการคัดกรอง กรุณาแก้ไขก่อนส่งอีกครั้ง</b>
                  <ul className="list-disc space-y-0.5 pl-5">
                    {blocked.reasons.map((r, i) => <li key={i}>{r.label}{r.law ? ` — ${r.law}` : ""}{r.excerpt ? ` (“${r.excerpt}”)` : ""}</li>)}
                  </ul>
                </div>
              )}
              <div>
                <label htmlFor="cTitle" className="mb-1.5 block text-sm font-semibold">ชื่อโพสต์ <span className="ml-1 text-xs font-normal text-muted-foreground">สั้น กระชับ บอกว่าใช้ทำอะไร</span></label>
                <input id="cTitle" className={field} value={d.title} maxLength={TITLE_MAX} onChange={(e) => set("title", e.target.value)} placeholder={d.type === "extension" ? "เช่น Skill สร้างสไลด์ PowerPoint ใน Claude" : "เช่น สรุปรายงานประชุมเป็นหัวข้อย่อย"} />
                <div className={cn("mt-1 flex justify-between text-xs", d.title.length >= TITLE_MAX ? "font-semibold text-destructive" : d.title.length >= TITLE_WARN ? "text-primary" : "text-muted-foreground")}>
                  <span>{d.title.length >= TITLE_WARN ? "ใกล้ถึงความยาวสูงสุด ชื่อยาวจะถูกตัดบนการ์ด" : ""}</span>
                  <span>{d.title.length}/{TITLE_MAX}</span>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
                  <label htmlFor="cBody" className="text-sm font-semibold">{d.type === "extension" ? "Skill นี้ช่วยอะไร" : d.type === "ai" ? "เนื้อหาเทคนิค" : "เนื้อหา Prompt"}</label>
                  <span className="text-xs text-muted-foreground">{d.body.length.toLocaleString()} ตัวอักษร</span>
                </div>
                {d.type === "prompt" && (
                  <div className="mb-2 flex flex-wrap gap-1.5" aria-label="แทรกส่วนประกอบ Prompt">
                    {SNIPPETS.map((s) => (
                      <button key={s.label} type="button" onClick={() => insert(s.text)} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[12px] font-semibold text-muted-foreground hover:bg-primary/12 hover:text-primary">
                        <Plus className="h-3 w-3" /> {s.label}
                      </button>
                    ))}
                  </div>
                )}
                <textarea
                  id="cBody"
                  ref={bodyRef}
                  className={cn(field, "min-h-[200px] resize-y font-mono text-[14px] leading-7")}
                  value={d.body}
                  onChange={(e) => set("body", e.target.value)}
                  placeholder={d.type === "extension" ? "อธิบายว่า Skill นี้ทำให้ AI ทำอะไรได้ เหมาะกับใคร และสั่งใช้อย่างไร" : "คุณคือ...\n\nช่วย...\n\nตอบเป็น...\nห้าม..."}
                />
              </div>

              {d.type === "extension" && (
                <>
                  <div>
                    <label htmlFor="cLink" className="mb-1.5 block text-sm font-semibold">ลิงก์ Skill หรือคู่มือทางการ <span className="ml-1 text-xs font-normal text-muted-foreground">https:// เท่านั้น ลิงก์จากแหล่งอื่นจะให้ผู้ดูแลตรวจก่อน</span></label>
                    <input id="cLink" inputMode="url" className={field} value={d.link} onChange={(e) => set("link", e.target.value.trim())} placeholder="https://github.com/anthropics/skills/..." />
                    <p className="mt-1.5 text-xs text-muted-foreground">Skill อาจมีโค้ดที่ AI สั่งรันได้ เปิดอ่านไฟล์ SKILL.md และเช็กผู้พัฒนาก่อนแนะนำให้คนอื่นติดตั้ง</p>
                  </div>
                  <ListEditor label="ข้อดี" hint="ไม่เกิน 3 ข้อ" max={3} items={d.pros} onChange={(v) => set("pros", v)} placeholder="เช่น ได้ไฟล์ที่เปิดแก้ต่อได้ทันที" />
                  <ListEditor label="ข้อจำกัดที่ควรรู้" hint="ไม่บังคับ" max={3} items={d.cons} onChange={(v) => set("cons", v)} placeholder="เช่น ใช้ได้เฉพาะบางแพ็กเกจ" />
                  <ListEditor label="ขั้นตอนติดตั้ง" hint="เรียงตามลำดับ" max={8} numbered items={d.steps} onChange={(v) => set("steps", v)} placeholder="เช่น เปิดหน้า Skills แล้วกด Add" />
                  <div>
                    <span className="mb-1.5 block text-sm font-semibold">ความยากของการติดตั้ง</span>
                    <div className="flex flex-wrap gap-2">
                      {[[1, "ง่าย"], [2, "ปานกลาง"], [3, "ยาก"]].map(([v, l]) => (
                        <button key={v} type="button" aria-pressed={d.difficulty === v} onClick={() => set("difficulty", v as number)} className={cn(chip, d.difficulty === v ? "border-primary bg-primary/12 text-primary" : "border-border text-muted-foreground")}>{l}</button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* ---------- ขั้น 3: รายละเอียด ---------- */}
          {step === 2 && (
            <>
              <div>
                <span className="mb-1.5 block text-sm font-semibold">เหมาะกับอาชีพ <span className="ml-1 text-xs font-normal text-muted-foreground">เลือก 1-3 อาชีพ — ช่วยให้คนที่ใช่เจอโพสต์ของคุณ</span></span>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {PROFESSIONS.map((p) => {
                    const on = d.professions.includes(p.id);
                    const full = !on && d.professions.length >= 3;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={full}
                        aria-pressed={on}
                        onClick={() => set("professions", on ? d.professions.filter((x) => x !== p.id) : [...d.professions, p.id])}
                        className={cn("relative flex flex-col items-center gap-1 rounded-2xl border p-2 text-center transition-all disabled:opacity-40", on ? "border-primary bg-primary/10" : "border-border hover:border-primary/40")}
                      >
                        {on && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-primary" />}
                        <ProfessionIcon p={p} size={36} />
                        <span className="text-[11.5px] font-semibold leading-tight">{p.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <ChipGroup label="หมวดหมู่การใช้งาน" options={CATEGORIES} value={d.category} onChange={(v) => set("category", v)} />
              <ChipGroup label="ใช้กับ AI ตัวไหน" options={TAGS_AI} value={d.aiTag} onChange={(v) => set("aiTag", v)} />

              <div>
                <span className="mb-1.5 block text-sm font-semibold">
                  รูปตัวอย่างผลลัพธ์ <span className="ml-1 text-xs font-normal text-muted-foreground">{d.type === "extension" ? "ภาพหน้าจอขณะใช้งานจริง" : "ภาพผลลัพธ์ที่ได้จริงจาก Prompt นี้ (แนะนำ ช่วยให้คนกดดูมากขึ้น)"}</span>
                </span>
                <input ref={fileRef} type="file" accept={IMAGE_ACCEPT.join(",")} className="sr-only" aria-label="เลือกรูป" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
                {d.image ? (
                  <div className="relative overflow-hidden rounded-2xl border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.image} alt="รูปที่แนบ" className="max-h-64 w-full bg-background/60 object-contain" />
                    <div className="absolute right-2 top-2 flex gap-1.5">
                      <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white hover:bg-black/85">เปลี่ยนรูป</button>
                      <button type="button" onClick={() => setD((x) => ({ ...x, image: null, uploadId: null }))} aria-label="ลบรูป" className="grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white hover:bg-black/85"><X className="h-4 w-4" /></button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files?.[0]); }}
                    disabled={imgBusy}
                    className="flex w-full flex-col items-center gap-1.5 rounded-2xl border border-dashed border-border bg-background/40 px-4 py-7 text-center transition-colors hover:border-primary/50"
                  >
                    {imgBusy ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <ImagePlus className="h-6 w-6 text-primary" />}
                    <b className="text-sm">{imgBusy ? "กำลังย่อและอัปโหลด…" : "คลิกเพื่อเลือกรูป หรือลากไฟล์มาวาง"}</b>
                    <small className="text-xs text-muted-foreground">JPG, PNG หรือ WebP — ระบบย่อขนาดให้อัตโนมัติ · ห้ามมีข้อมูลส่วนตัวในภาพ</small>
                  </button>
                )}
                {!d.image && (
                  <p className="mt-1.5 text-xs text-muted-foreground">ไม่แนบก็ได้ — ระบบจะใช้ภาพประกอบหมวด “{d.category || "ที่คุณเลือก"}” ให้อัตโนมัติ (ดูตัวอย่างทางขวา)</p>
                )}
              </div>
            </>
          )}

          {/* ---------- ขั้น 4: ตรวจทาน ---------- */}
          {step === 3 && (
            <div className="glass space-y-4 rounded-3xl p-5">
              <h2 className="font-display text-lg font-bold">ตรวจทานก่อนเผยแพร่</h2>
              <ul className="space-y-2 text-sm">
                {[
                  [!!d.title && !!d.body, "มีชื่อและเนื้อหาครบ"],
                  [d.professions.length > 0 && !!d.category && !!d.aiTag, "เลือกอาชีพ หมวดหมู่ และ AI แล้ว"],
                  [!!d.image, d.image ? "มีรูปตัวอย่างผลลัพธ์" : "ไม่มีรูปผลลัพธ์ — ใช้ภาพประกอบหมวดอัตโนมัติ (แนบรูปจริงจะช่วยให้คนกดดูมากขึ้น)"],
                  ...(d.type === "prompt" ? [[score >= 3, `Prompt ครบองค์ประกอบ ${score}/4 (แนะนำ 3 ขึ้นไป)`] as [boolean, string]] : []),
                ].map(([ok, l]) => (
                  <li key={l as string} className="flex items-center gap-2">
                    {ok ? <CheckCircle2 className="h-4 w-4 text-type-prompt" /> : <Minus className="h-4 w-4 text-muted-foreground" />}
                    <span className={ok ? "" : "text-muted-foreground"}>{l as string}</span>
                  </li>
                ))}
              </ul>
              <div className="flex gap-3 rounded-2xl bg-secondary/60 p-4 text-[13px] text-muted-foreground">
                <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
                <p>
                  โพสต์ทุกชิ้นผ่านการคัดกรองอัตโนมัติด้วย AI และฐานความรู้กฎหมายไทย (เช่น พ.ร.บ.คอมพิวเตอร์ฯ, PDPA) ก่อนเผยแพร่ หากพบประเด็นที่ต้องตรวจ ผู้ดูแลจะพิจารณาก่อนแสดงผล การกดเผยแพร่ถือว่าคุณยืนยันว่าเนื้อหาเป็นของคุณหรือมีสิทธิ์เผยแพร่ ตาม
                  <a href="/guidelines" target="_blank" className="mx-1 font-semibold text-primary hover:underline">แนวทางชุมชน</a>
                </p>
              </div>
            </div>
          )}

          {err && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">{err}</p>}

          <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
            <Button variant="ghost" onClick={() => (step === 0 || (editing && step === 1) ? router.back() : setStep(step - 1))}>
              <ArrowLeft className="h-4 w-4" /> {step === 0 || (editing && step === 1) ? "ยกเลิก" : "ย้อนกลับ"}
            </Button>
            {step < 3 ? (
              <Button onClick={next} disabled={imgBusy}>ถัดไป <ArrowRight className="h-4 w-4" /></Button>
            ) : (
              <Button onClick={submit} disabled={busy} size="lg">
                {published ? <><Check className="h-4 w-4" /> เผยแพร่แล้ว กำลังเปิดโพสต์…</> : busy ? <><Loader2 className="h-4 w-4 animate-spin" /> กำลังคัดกรอง…</> : editing ? "บันทึกการแก้ไข" : "เผยแพร่"}
              </Button>
            )}
          </div>
        </div>

        {/* ---------- ตัวอย่างสด ---------- */}
        <aside className="space-y-4 lg:sticky lg:top-[84px] lg:self-start">
          <div className="glass overflow-hidden rounded-2xl">
            <p className="border-b border-border px-4 py-2 text-[11.5px] font-semibold text-muted-foreground">ตัวอย่างการแสดงบนการ์ด</p>
            <div className="relative aspect-[16/9] bg-secondary">
              <PostCover post={{ ...preview, image: d.image }} />
              {!d.image && <span className="absolute bottom-2 right-2 rounded-full bg-black/45 px-2 py-0.5 text-[10.5px] text-white">ภาพประกอบหมวดอัตโนมัติ</span>}
            </div>
            <div className="p-4">
              <span className={cn("mb-1.5 inline-flex items-center gap-1 text-[11.5px] font-bold", meta.text)}><meta.Icon className="h-3 w-3" /> {meta.label}</span>
              <p className={cn("line-clamp-2 font-semibold leading-snug", !d.title && "text-muted-foreground")}>{preview.title}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {d.aiTag && <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[11.5px] text-accent">#{d.aiTag}</span>}
                {d.category && <span className="rounded-full bg-pink-500/12 px-2 py-0.5 text-[11.5px] text-pink-700 dark:text-pink-300">#{d.category}</span>}
              </div>
            </div>
          </div>
          {d.type === "prompt" && (
            <div className="glass rounded-2xl p-4">
              <div className="mb-2 flex items-baseline justify-between">
                <b className="text-sm">ความครบของ Prompt</b>
                <span className="font-display text-xl font-bold text-gradient">{score}/4</span>
              </div>
              <div className="mb-3 flex gap-1">
                {rubric.map((r) => <span key={r.key} className={cn("h-1.5 flex-1 rounded-full", r.pass ? "bg-primary" : "bg-border")} />)}
              </div>
              <ul className="space-y-1.5">
                {rubric.map((r) => (
                  <li key={r.key} className="flex gap-2 text-[12.5px]">
                    {r.pass ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-type-prompt" /> : <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
                    <span><b>{r.label}</b>{!r.pass && <span className="block text-muted-foreground">{r.hint}</span>}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function ChipGroup({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)} className={cn(chip, value === o ? "border-primary bg-primary/12 text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function ListEditor({ label, hint, items, onChange, max, numbered, placeholder }: { label: string; hint: string; items: string[]; onChange: (v: string[]) => void; max: number; numbered?: boolean; placeholder: string }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">{label} <span className="ml-1 text-xs font-normal text-muted-foreground">{hint}</span></span>
      <div className="space-y-2">
        {items.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            {numbered && <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-type-ext/15 text-xs font-bold text-type-ext">{i + 1}</span>}
            <input aria-label={`${label} ข้อ ${i + 1}`} className={field} value={v} maxLength={160} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
            {items.length > 1 && (
              <button type="button" aria-label="ลบรายการ" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive"><X className="h-4 w-4" /></button>
            )}
          </div>
        ))}
      </div>
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, ""])} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
          <Plus className="h-3.5 w-3.5" /> เพิ่ม
        </button>
      )}
    </div>
  );
}
