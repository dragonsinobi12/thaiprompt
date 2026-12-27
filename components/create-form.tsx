"use client";

import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bot, Check, ChevronDown, Clock, ImagePlus, Loader2, Plus, Puzzle, Sparkles, X } from "lucide-react";
import { SKILL_LABEL, CATEGORIES, TAGS_AI, TITLE_MAX, TITLE_WARN, type PostView } from "@/lib/data";
import type { ModerationResult } from "@/lib/db/schema";
import { PROFESSIONS, professionById } from "@/lib/professions";
import { evaluateRubric, GENERIC_RUBRIC } from "@/lib/practice";
import { apiFetch, ClientApiError } from "@/lib/client/api";
import { IMAGE_ACCEPT, IMAGE_MAX_SOURCE, shrinkImage } from "@/lib/client/image";
import { INSTALL_STEPS } from "@/lib/skill-steps";
import { forgetLists } from "@/lib/client/use-posts";
import { autoFill, type Own } from "@/lib/suggest-details";
import { postInput } from "@/lib/validation";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PostCardFace } from "@/components/post-card";
import { ProfessionIcon } from "@/components/profession-icon";

type Type = PostView["type"];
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
type Field = "title" | "body" | "link" | "steps" | "pros" | "cons" | "aiTag" | "category" | "professions";

const EMPTY: Draft = { type: "prompt", title: "", body: "", category: "", aiTag: "", professions: [], link: "", pros: [], cons: [], steps: [], difficulty: 1, image: null, uploadId: null };
const OWN_ALL: Own = { category: true, professions: true, aiTag: true, steps: true };
const DRAFT_KEY = "tp_draft_v1";
const LAST_AI_KEY = "tp_last_ai";

const TEMPLATES: { label: string; body: string }[] = [
  { label: "สรุปเอกสาร", body: "คุณคือ[บทบาท เช่น ผู้ช่วยสรุปเอกสารมืออาชีพ]\n\nช่วยสรุปเนื้อหาต่อไปนี้ให้เหลือ [จำนวน] บรรทัด สำหรับ[กลุ่มผู้อ่าน]\n- เน้นใจความสำคัญและตัวเลข\n- ถ้าข้อมูลไม่ชัดเจน ให้เขียนว่า \"ไม่ระบุ\" ห้ามเดา\n\nเนื้อหา:\n\"\"\"\n[วางเนื้อหา]\n\"\"\"" },
  { label: "เขียนแคปชัน", body: "คุณคือนักเขียนแคปชันที่เข้าใจ[กลุ่มเป้าหมาย]\n\nสินค้าหรือหัวข้อ: [หัวข้อ]\nจุดเด่น: [จุดเด่น]\n\nเขียน [จำนวน] แบบ แต่ละแบบไม่เกิน [จำนวน] บรรทัด\nห้ามอ้างข้อมูลที่ไม่มีหลักฐาน" },
  { label: "สร้างภาพ", body: "สร้างภาพ[สิ่งที่อยากเห็น] สไตล์[สไตล์ เช่น สีน้ำ]\nแสง: [แสง เช่น แสงเช้านุ่ม ๆ]\nโทนสี: [โทนสี]\nมุมภาพ: [มุมภาพ]\nไม่มีตัวหนังสือในภาพ" },
  { label: "ช่วยเขียนโค้ด", body: "คุณคือนักพัฒนาอาวุโสด้าน[ภาษา]\n\nบริบท: [อธิบายโปรเจกต์]\nงาน: [สิ่งที่ต้องการ]\n\nตอบเป็น: 1) แนวทางสั้น ๆ 2) โค้ดที่ใช้ได้จริง 3) วิธีทดสอบ\nห้ามเพิ่มไลบรารีใหม่ถ้าไม่จำเป็น" },
];

/** ข้อความที่แทรกให้เมื่อกดองค์ประกอบที่ยังขาด (key ตรงกับ GENERIC_RUBRIC) */
const SNIPPETS: Record<string, string> = {
  role: "คุณคือ[บทบาท]\n",
  context: "\nบริบท: [ข้อมูลที่ AI ต้องรู้]\n",
  format: "\nตอบเป็น [จำนวน] ข้อ ไม่เกิน [จำนวน] บรรทัด\n",
  constraint: "\nห้าม[สิ่งที่ไม่ต้องการ] ถ้าข้อมูลไม่พอให้ถามกลับก่อน\n",
};

const FIELD_ID: Record<Field, string> = { title: "cTitle", body: "cBody", link: "cLink", steps: "cSteps", pros: "cPros", cons: "cCons", aiTag: "cAi", category: "cCategory", professions: "cProfs" };
const ORDER: Record<Type, Field[]> = {
  prompt: ["title", "body", "aiTag", "category", "professions"],
  extension: ["link", "title", "body", "aiTag", "steps", "category", "professions", "pros", "cons"],
  ai: ["title", "body", "aiTag", "category", "professions"],
};
const BODY_LABEL: Record<Type, string> = { prompt: "Prompt", extension: "Skill นี้ช่วยอะไร", ai: "เนื้อหาเทคนิค" };
const shortName = (f: Field, t: Type) =>
  ({ title: "ชื่อเรื่อง", body: t === "extension" ? "ช่วยอะไร" : BODY_LABEL[t], link: "ลิงก์", steps: "วิธีติดตั้ง", pros: "ข้อดี", cons: "ข้อจำกัด", aiTag: "AI ที่ใช้", category: "หมวดหมู่", professions: "อาชีพ" })[f];

const control = "w-full rounded-xl border border-muted-foreground/30 bg-background px-3.5 text-[16px] outline-none transition-colors placeholder:text-muted-foreground/85 hover:border-muted-foreground/40 focus:border-primary focus:ring-2 focus:ring-primary/25 aria-[invalid=true]:border-destructive";
const pill = "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-medium transition-colors";
const pillOff = "border-border text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground";
const pillOn = "border-primary bg-primary/12 text-primary";

function fromPost(p: PostView): Draft {
  return { type: p.type, title: p.title, body: p.body, category: p.cat, aiTag: p.ai, professions: p.professions, link: p.link ?? "", pros: p.pros, cons: p.cons, steps: p.steps, difficulty: p.difficulty ?? 1, image: p.image, uploadId: null };
}

/** หนึ่งบรรทัดคือหนึ่งข้อ และตัดเลขหรือขีดหน้าข้อที่ติดมากับการวาง (หน้าโพสต์ใส่เลขให้เอง) */
const lines = (a: string[]) => a.map((s) => s.replace(/^\s*(?:\d{1,2}[.)]|[-•*])\s+/, "").trim()).filter(Boolean);

function payload(d: Draft) {
  const base = { type: d.type, title: d.title, body: d.body, category: d.category, aiTag: d.aiTag, professions: d.professions, uploadId: d.uploadId };
  return d.type === "extension" ? { ...base, link: d.link, pros: lines(d.pros), cons: lines(d.cons), steps: lines(d.steps), difficulty: d.difficulty } : base;
}

/** ทุกช่องที่ยังไม่ผ่าน เรียงตามลำดับบนหน้า — บอกครั้งเดียวครบ ไม่ทยอยบอกทีละข้อ */
function findProblems(d: Draft): [Field, string][] {
  const r = postInput.safeParse(payload(d));
  if (r.success) return [];
  const blank: Partial<Record<Field, string>> = {
    title: !d.title.trim() ? "ใส่ชื่อเรื่องสั้น ๆ ว่าใช้ทำอะไร" : undefined,
    body: !d.body.trim() ? (d.type === "prompt" ? "วางหรือพิมพ์ Prompt ตรงนี้" : d.type === "extension" ? "เล่าสั้น ๆ ว่า Skill นี้ช่วยอะไร" : "ใส่เนื้อหาเทคนิค") : undefined,
    link: !d.link.trim() ? "วางลิงก์ที่ขึ้นต้นด้วย https://" : undefined,
  };
  const found = new Map<Field, string>();
  for (const i of r.error.issues) {
    const f = String(i.path[0]) as Field;
    if (!found.has(f)) found.set(f, blank[f] ?? i.message);
  }
  return ORDER[d.type].filter((f) => found.has(f)).map((f) => [f, found.get(f)!]);
}

export function CreateForm({ isAdmin, existing }: { isAdmin: boolean; existing: PostView | null }) {
  const router = useRouter();
  const { toast, profession } = useApp();
  const editing = !!existing;
  const [d, setD] = useState<Draft>(existing ? fromPost(existing) : EMPTY);
  const [own, setOwn] = useState<Own>(existing ? OWN_ALL : {});
  const [tried, setTried] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [published, setPublished] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [blocked, setBlocked] = useState<ModerationResult | null>(null);
  const [done, setDone] = useState<{ id: string; status: string; moderation: ModerationResult } | null>(null);
  const [allProfs, setAllProfs] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const blockedRef = useRef<HTMLDivElement>(null);
  const restored = useRef(false);
  const lastAi = useRef("");

  /* กู้คืน/บันทึกฉบับร่างอัตโนมัติ (เฉพาะโพสต์ใหม่) */
  useEffect(() => {
    if (editing || restored.current) return;
    restored.current = true;
    try {
      const ai = localStorage.getItem(LAST_AI_KEY) ?? "";
      if (TAGS_AI.includes(ai)) lastAi.current = ai;
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const { own: savedOwn, ...rest } = JSON.parse(raw) as Partial<Draft> & { own?: Own };
      if (!rest.title && !rest.body) return;
      const saved = { ...EMPTY, ...rest };
      setD(saved);
      setOwn(savedOwn ?? { category: !!saved.category, professions: saved.professions.length > 0, aiTag: !!saved.aiTag, steps: saved.steps.length > 0 });
      toast("เปิดฉบับร่างล่าสุดให้แล้ว");
    } catch {}
  }, [editing, toast]);
  useEffect(() => {
    if (editing || done || published) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, own }));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [d, own, editing, done, published]);

  /* เลือกหมวดหมู่ อาชีพ และ AI ให้ก่อนจากข้อความที่พิมพ์ จนกว่าผู้เขียนจะเลือกเอง */
  useEffect(() => {
    if (own.category && own.professions && own.aiTag && (own.steps || d.type !== "extension")) return;
    const t = setTimeout(() => setD((x) => autoFill(x, own, { profession, ai: lastAi.current })), 300);
    return () => clearTimeout(t);
  }, [d.title, d.body, d.link, d.type, own, profession]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErr(null);
  };
  const choose = <K extends keyof Own & keyof Draft>(k: K, v: Draft[K]) => {
    setOwn((o) => ({ ...o, [k]: true }));
    set(k, v);
  };

  const problems = useMemo(() => findProblems(d), [d]);
  const errorOf = (f: Field) => (tried ? problems.find(([k]) => k === f)?.[1] : undefined);
  const rubric = useMemo(() => evaluateRubric(d.body, GENERIC_RUBRIC), [d.body]);
  const score = rubric.filter((r) => r.pass).length;
  const firstMissing = rubric.find((r) => !r.pass);
  const typed = !!d.body.trim();
  // ก่อนเริ่มเขียน ยังไม่นับช่องที่ระบบจะเลือกให้เอง
  const todo = problems.filter(([f]) => tried || typed || (f !== "category" && f !== "professions"));
  const autoPicked = !editing && ((!own.category && !!d.category) || (!own.professions && d.professions.length > 0));

  const write = (text: string, at: number, from: string) => {
    set("body", from);
    const bracket = text.indexOf("[");
    requestAnimationFrame(() => {
      const el = bodyRef.current;
      if (!el) return;
      el.focus();
      if (bracket >= 0) el.setSelectionRange(at + bracket, at + text.indexOf("]", bracket) + 1);
      else el.setSelectionRange(at + text.length, at + text.length);
    });
  };
  /** บทบาทอยู่ต้นข้อความเสมอ ส่วนอื่นแทรกตรงเคอร์เซอร์ แล้วเลือกช่อง [ ] แรกไว้ให้พิมพ์ทับได้เลย */
  const insert = (key: string) => {
    const text = SNIPPETS[key];
    const at = key === "role" ? 0 : (bodyRef.current?.selectionEnd ?? d.body.length);
    write(text, at, d.body.slice(0, at) + text + d.body.slice(at));
  };

  const pick = async (file?: File | null) => {
    if (!file) return;
    if (!IMAGE_ACCEPT.includes(file.type)) return setImgErr("ใช้ได้เฉพาะไฟล์ JPG, PNG หรือ WebP");
    if (file.size > IMAGE_MAX_SOURCE) return setImgErr("ไฟล์ใหญ่เกิน 15 MB ลองย่อรูปก่อน");
    setImgBusy(true);
    setImgErr(null);
    try {
      const blob = await shrinkImage(file);
      const r = await apiFetch<{ id: string; url: string; review: boolean }>("/api/upload", { method: "POST", raw: blob, quiet: true });
      setD((x) => ({ ...x, image: r.url, uploadId: r.id }));
      if (r.review) toast("รูปนี้จะให้ผู้ดูแลตรวจพร้อมกับโพสต์");
    } catch (e) {
      setImgErr(e instanceof ClientApiError ? e.message : "อัปโหลดรูปไม่สำเร็จ ลองไฟล์อื่น");
    } finally {
      setImgBusy(false);
    }
  };
  const onPaste = (e: ClipboardEvent) => {
    const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
    if (!file) return;
    e.preventDefault();
    void pick(file);
  };

  const submitting = useRef(false);
  const submit = async () => {
    // กันกดซ้ำ: ref ทำงานทันทีแม้ state ยังไม่อัปเดต
    if (submitting.current) return;
    setTried(true);
    // วางข้อความแล้วกดเผยแพร่ทันที: เลือกช่องที่เหลือให้ตรงนี้เลย ไม่ต้องรอให้กดซ้ำ
    const ready = autoFill(d, own, { profession, ai: lastAi.current });
    setD(ready);
    const missing = findProblems(ready);
    if (missing.length) {
      const el = document.getElementById(FIELD_ID[missing[0][0]]);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
      return;
    }
    submitting.current = true;
    setBusy(true);
    setBlocked(null);
    setErr(null);
    try {
      const r = await apiFetch<{ id: string; status: string; moderation: ModerationResult }>(editing ? `/api/posts/${existing!.id}` : "/api/posts", { method: editing ? "PUT" : "POST", body: { ...payload(ready), ...(existing?.image && !ready.image ? { removeImage: true } : {}) }, quiet: true });
      try {
        localStorage.removeItem(DRAFT_KEY);
        localStorage.setItem(LAST_AI_KEY, ready.aiTag);
      } catch {}
      forgetLists();
      if (r.status === "published") {
        // สำเร็จแล้ว: ล็อกปุ่มไว้ตลอดระหว่างเปลี่ยนหน้า เพื่อไม่ให้กดเผยแพร่ซ้ำ
        setPublished(true);
        toast(editing ? "บันทึกการแก้ไขแล้ว" : "เผยแพร่แล้ว ได้รับ XP เพิ่ม");
        router.replace(`/post/${r.id}`);
        router.refresh();
        return;
      }
      setDone(r);
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (e instanceof ClientApiError && e.code === "blocked") {
        setBlocked((e.data?.moderation as ModerationResult) ?? null);
        setErr(e.message);
        requestAnimationFrame(() => blockedRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
      } else if (e instanceof ClientApiError && e.status === 401) {
        router.push(`/login?callbackUrl=${encodeURIComponent(editing ? `/create?edit=${existing!.id}` : "/create")}`);
      } else setErr(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ ลองอีกครั้ง");
    }
    submitting.current = false;
    setBusy(false);
  };

  const startOver = () => {
    setD(EMPTY);
    setOwn({});
    setTried(false);
    setDone(null);
    setErr(null);
    setBlocked(null);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-7 text-center">
        <Clock className="mx-auto mb-3 h-10 w-10 text-gold" />
        <h1 className="font-display text-2xl font-bold">ส่งให้ผู้ดูแลตรวจแล้ว</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">มีบางจุดที่ควรให้คนช่วยดูก่อนเผยแพร่ พอผ่านแล้วโพสต์จะขึ้นในคลังและคุณจะได้รับ XP</p>
        <ul className="mx-auto mt-4 max-w-md space-y-1.5 text-left text-sm">
          {done.moderation.reasons.map((r, i) => (
            <li key={i} className="flex gap-2 rounded-xl bg-secondary px-3 py-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>{r.label}{r.law && <small className="block text-muted-foreground">{r.law}</small>}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => router.push(`/post/${done.id}`)}>ดูโพสต์ของฉัน</Button>
          <Button onClick={startOver}>สร้างโพสต์ใหม่</Button>
        </div>
      </div>
    );
  }

  const isExt = d.type === "extension";
  const readySteps = isExt ? INSTALL_STEPS[d.aiTag] : undefined;
  const preview = { ...d, title: d.title.trim() || "ชื่อเรื่องของคุณ", cat: d.category, ai: d.aiTag, status: "published" as const };
  const types: [Type, typeof Sparkles, string][] = [["prompt", Sparkles, "Prompt"], ["extension", Puzzle, SKILL_LABEL], ...(isAdmin ? ([["ai", Bot, "เคล็ดลับ AI"]] as [Type, typeof Sparkles, string][]) : [])];

  return (
    <div className="mx-auto max-w-[1000px]" onPaste={onPaste}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="font-display text-[clamp(26px,3.4vw,34px)] font-bold tracking-tight">{editing ? "แก้ไขโพสต์" : "สร้างโพสต์"}</h1>
          <p className="mt-0.5 text-[15px] text-muted-foreground">
            {editing ? "แก้แล้วระบบจะคัดกรองให้อีกครั้งก่อนแสดงผล" : isExt ? "แนะนำ Skill ที่คุณใช้แล้วดี ให้คนอื่นติดตั้งตามได้" : "เขียนแค่ช่วงแรกก็โพสต์ได้แล้ว ส่วนที่เหลือเราเลือกให้ก่อน ปรับได้ทุกช่อง"}
          </p>
        </div>
        {!editing && (
          <div role="radiogroup" aria-label="จะโพสต์อะไร" className="inline-flex rounded-full border border-border bg-card p-1">
            {types.map(([k, Icon, l]) => (
              <button key={k} type="button" role="radio" aria-checked={d.type === k} onClick={() => set("type", k)} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14.5px] font-semibold transition-colors", d.type === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="h-4 w-4" /> {l}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {blocked && (
            <div ref={blockedRef} role="alert" className="rounded-2xl border border-destructive/50 bg-destructive/10 p-4 text-[14.5px]">
              <b className="flex items-center gap-1.5 text-destructive"><AlertTriangle className="h-4 w-4" /> ยังเผยแพร่ไม่ได้ ลองแก้จุดเหล่านี้แล้วส่งอีกครั้ง</b>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {blocked.reasons.map((r, i) => <li key={i}>{r.label}{r.law ? ` (${r.law})` : ""}{r.excerpt ? ` พบคำว่า “${r.excerpt}”` : ""}</li>)}
              </ul>
            </div>
          )}

          {/* ---------- ช่วงที่ 1 ---------- */}
          <Phase n={1} title={isExt ? "เล่าเรื่อง Skill" : "เขียน"}>
            {isExt && (
              <Row id="cLink" label="ลิงก์ Skill หรือคู่มือทางการ" error={errorOf("link")} help="เปิดอ่านไฟล์ SKILL.md ก่อนแนะนำ เพราะ Skill อาจมีโค้ดที่ AI รันได้ ลิงก์นอกแหล่งทางการจะให้ผู้ดูแลช่วยตรวจก่อน">
                <input id="cLink" inputMode="url" className={cn(control, "h-11")} aria-invalid={!!errorOf("link")} aria-describedby="cLink-note" value={d.link} onChange={(e) => set("link", e.target.value.trim())} placeholder="https://github.com/anthropics/skills/..." />
              </Row>
            )}

            <Row id="cTitle" label="ชื่อเรื่อง" error={errorOf("title")} aside={d.title.length >= TITLE_WARN ? <span className={d.title.length >= TITLE_MAX ? "font-semibold text-destructive" : undefined}>{d.title.length}/{TITLE_MAX}</span> : undefined}>
              <input
                id="cTitle"
                className={cn(control, "h-12 text-[18px] font-semibold placeholder:font-normal")}
                aria-invalid={!!errorOf("title")}
                aria-describedby="cTitle-note"
                value={d.title}
                maxLength={TITLE_MAX}
                enterKeyHint="next"
                onChange={(e) => set("title", e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  bodyRef.current?.focus();
                }}
                placeholder={isExt ? "เช่น Skill ทำสไลด์ PowerPoint ใน Claude" : "เช่น สรุปรายงานประชุมเป็นหัวข้อย่อย"}
              />
            </Row>

            <Row id="cBody" label={BODY_LABEL[d.type]} error={errorOf("body")}>
              <textarea
                id="cBody"
                ref={bodyRef}
                className={cn(control, "max-h-[60vh] resize-y py-3 leading-7 [field-sizing:content]", isExt ? "min-h-[108px]" : "min-h-[184px]")}
                aria-invalid={!!errorOf("body")}
                aria-describedby="cBody-note"
                value={d.body}
                onChange={(e) => set("body", e.target.value)}
                placeholder={isExt ? "เช่น ช่วยให้ Claude ทำสไลด์เป็นไฟล์ .pptx ที่แก้ต่อได้ เหมาะกับครูที่ทำสื่อสอนบ่อย" : "วาง Prompt ที่คุณใช้แล้วได้ผลดี"}
              />
              {d.type === "prompt" && !typed && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="mr-0.5 text-[14px] text-muted-foreground">หรือเริ่มจากแม่แบบ</span>
                  {TEMPLATES.map((t) => (
                    <button key={t.label} type="button" onClick={() => write(t.body, 0, t.body)} className={cn(pill, pillOff)}>{t.label}</button>
                  ))}
                </div>
              )}
              {d.type === "prompt" && typed && (
                <div className="mt-2.5">
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="องค์ประกอบของ Prompt">
                    <span className="mr-0.5 text-[14px] text-muted-foreground">ความครบ <b className="font-semibold text-foreground">{score}/4</b></span>
                    {rubric.map((r) =>
                      r.pass ? (
                        <span key={r.key} className="inline-flex min-h-8 items-center gap-1 rounded-full bg-primary/12 px-3 text-[13.5px] font-medium text-primary"><Check className="h-3.5 w-3.5" /> {r.label}</span>
                      ) : (
                        <button key={r.key} type="button" title={r.hint} onClick={() => insert(r.key)} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-dashed border-muted-foreground/40 px-3 text-[13.5px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"><Plus className="h-3.5 w-3.5" /> {r.label}</button>
                      ),
                    )}
                  </div>
                  {firstMissing && <p className="mt-1.5 text-[13.5px] text-muted-foreground">ลองเพิ่ม{firstMissing.label}: {firstMissing.hint}</p>}
                </div>
              )}
            </Row>

            <Row id="cAi" label="ใช้กับ AI ตัวไหน" error={errorOf("aiTag")} group>
              <div id="cAi" tabIndex={-1} role="radiogroup" aria-label="ใช้กับ AI ตัวไหน" aria-describedby="cAi-note" className="flex flex-wrap gap-2 outline-none">
                {TAGS_AI.map((o) => (
                  <button key={o} type="button" role="radio" aria-checked={d.aiTag === o} onClick={() => choose("aiTag", o)} className={cn(pill, d.aiTag === o ? pillOn : pillOff)}>{o}</button>
                ))}
              </div>
            </Row>

            {isExt && (
              <Row
                id="cSteps"
                label="วิธีติดตั้ง"
                error={errorOf("steps")}
                help={!own.steps && d.steps.length > 0 ? `ใส่ขั้นตอนของ ${d.aiTag} ให้แล้ว ถ้า Skill นี้ติดตั้งต่างออกไป แก้ได้เลย` : undefined}
                aside="หนึ่งบรรทัดต่อหนึ่งขั้นตอน"
              >
                <textarea
                  id="cSteps"
                  className={cn(control, "max-h-[50vh] min-h-[124px] resize-y py-3 leading-7 [field-sizing:content]")}
                  aria-invalid={!!errorOf("steps")}
                  aria-describedby="cSteps-note"
                  value={d.steps.join("\n")}
                  onChange={(e) => choose("steps", e.target.value ? e.target.value.split("\n") : [])}
                  placeholder={"เปิดหน้า Skills แล้วกด Add\nเลือกไฟล์ Skill\nลองสั่งงาน"}
                />
                {readySteps && !d.steps.some((s) => s.trim()) && (
                  <button type="button" onClick={() => choose("steps", readySteps)} className={cn(pill, pillOff, "mt-2.5")}>
                    <Plus className="h-4 w-4" /> ใส่ขั้นตอนติดตั้งของ {d.aiTag} ให้
                  </button>
                )}
              </Row>
            )}
          </Phase>

          {/* ---------- ช่วงที่ 2 ---------- */}
          <Phase n={2} title="ช่วยให้คนหาเจอ" note={autoPicked ? "เลือกให้ก่อนจากข้อความของคุณ ถ้าไม่ตรงเปลี่ยนได้เลย" : editing ? undefined : "พอเขียนช่วงแรกแล้ว เราจะเลือกให้ก่อน แล้วค่อยปรับได้"}>
            <Row id="cCategory" label="หมวดหมู่" error={errorOf("category")}>
              <div className="relative max-w-xs">
                <select id="cCategory" aria-invalid={!!errorOf("category")} aria-describedby="cCategory-note" value={d.category} onChange={(e) => choose("category", e.target.value)} className={cn(control, "h-11 appearance-none pr-10", !d.category && "text-muted-foreground")}>
                  <option value="" disabled>เลือกหมวดหมู่</option>
                  {CATEGORIES.map((c) => <option key={c} value={c} className="bg-popover text-foreground">{c}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </Row>

            <Row id="cProfs" label="เหมาะกับอาชีพ" error={errorOf("professions")} group aside="ไม่เกิน 3 อาชีพ">
              <ProfessionField value={d.professions} open={allProfs || (typed && !d.professions.length)} onOpen={() => setAllProfs(true)} onClose={() => setAllProfs(false)} onChange={(v) => choose("professions", v)} />
            </Row>

            <ImageField d={d} busy={imgBusy} error={imgErr} fileRef={fileRef} onPick={pick} onRemove={() => setD((x) => ({ ...x, image: null, uploadId: null }))} />

            {isExt && (
              <details className="group/more rounded-xl border border-border" open={editing && (d.pros.length > 0 || d.cons.length > 0) ? true : undefined}>
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 px-3.5 text-[14.5px] font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="h-4 w-4 transition-transform group-open/more:rotate-180" /> ข้อดี ข้อจำกัด และความยาก (ไม่บังคับ)
                </summary>
                <div className="space-y-4 px-3.5 pb-4 pt-1">
                  {([["pros", "ข้อดี", "ได้ไฟล์ที่เปิดแก้ต่อได้ทันที"], ["cons", "ข้อจำกัดที่ควรรู้", "ใช้ได้เฉพาะบางแพ็กเกจ"]] as const).map(([k, l, ph]) => (
                    <Row key={k} id={FIELD_ID[k]} label={l} error={errorOf(k)} aside="บรรทัดละข้อ ไม่เกิน 3 ข้อ">
                      <textarea id={FIELD_ID[k]} aria-describedby={`${FIELD_ID[k]}-note`} className={cn(control, "min-h-[76px] resize-y py-2.5 leading-7 [field-sizing:content]")} value={d[k].join("\n")} onChange={(e) => set(k, e.target.value ? e.target.value.split("\n") : [])} placeholder={`เช่น ${ph}`} />
                    </Row>
                  ))}
                  <div role="radiogroup" aria-label="ความยากในการติดตั้ง">
                    <span className="mb-1.5 block text-[14.5px] font-semibold">ความยากในการติดตั้ง</span>
                    <div className="flex flex-wrap gap-2">
                      {([[1, "ง่าย"], [2, "ปานกลาง"], [3, "ยาก"]] as const).map(([v, l]) => (
                        <button key={v} type="button" role="radio" aria-checked={d.difficulty === v} onClick={() => set("difficulty", v)} className={cn(pill, d.difficulty === v ? pillOn : pillOff)}>{l}</button>
                      ))}
                    </div>
                  </div>
                </div>
              </details>
            )}
          </Phase>

          <p className="px-1 text-[13.5px] leading-relaxed text-muted-foreground">
            ทุกโพสต์ผ่านการคัดกรองอัตโนมัติก่อนแสดง ถ้ามีจุดที่ต้องดูเพิ่ม ผู้ดูแลจะช่วยตรวจให้ ก่อนส่ง ลองดูอีกทีว่าไม่มีข้อมูลส่วนตัวของผู้อื่นทั้งในข้อความและในรูป
          </p>
        </div>

        <aside aria-label="ตัวอย่างการ์ด" className="hidden lg:sticky lg:top-[88px] lg:block lg:self-start">
          <p className="mb-2 text-[13.5px] text-muted-foreground">คนอื่นจะเห็นแบบนี้</p>
          <PostCardFace post={preview} />
        </aside>
        <details className="rounded-2xl border border-border lg:hidden">
          <summary className="flex min-h-12 cursor-pointer items-center px-4 text-[14.5px] font-medium text-muted-foreground">ดูตัวอย่างการ์ด</summary>
          <div className="px-4 pb-4"><PostCardFace post={preview} /></div>
        </details>
      </div>

      {/* ---------- แถบเผยแพร่ เห็นตลอด ไม่ต้องเลื่อนหา ---------- */}
      <div className="sticky bottom-0 z-40 -mx-4 mt-6 border-t border-border bg-background px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:bottom-4 sm:mx-0 sm:rounded-2xl sm:border sm:bg-card sm:pb-3 sm:shadow-[0_16px_40px_-16px_rgb(0_0_0/0.55)]">
        {err && <p role="alert" className="mb-2.5 rounded-lg bg-destructive/10 px-3 py-2 text-[14px] font-medium text-destructive">{err}</p>}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p aria-live="polite" className={cn("text-[14.5px] font-medium leading-snug", tried && todo.length ? "text-destructive" : todo.length ? "text-muted-foreground" : "text-primary")}>
              {busy ? "กำลังคัดกรองเนื้อหา…" : todo.length ? `เหลืออีก ${todo.length} อย่าง: ${todo.map(([f]) => shortName(f, d.type)).join(", ")}` : editing ? "พร้อมบันทึก" : "ครบแล้ว กดเผยแพร่ได้เลย"}
            </p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">
              เผยแพร่แล้วถือว่าคุณ<a href="/guidelines" target="_blank" className="underline underline-offset-2 hover:text-foreground">มีสิทธิ์ในเนื้อหานี้</a>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {editing ? (
              <Button variant="ghost" onClick={() => router.back()}>ยกเลิก</Button>
            ) : (
              typed && <Button variant="ghost" onClick={startOver} className="hidden sm:inline-flex">ล้างฉบับร่าง</Button>
            )}
            <Button size="lg" onClick={() => void submit()} disabled={busy || imgBusy || published}>
              {published ? <><Check className="h-5 w-5" /> เผยแพร่แล้ว</> : busy ? <><Loader2 className="h-5 w-5 animate-spin" /> รอสักครู่</> : editing ? "บันทึกการแก้ไข" : "เผยแพร่"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** หนึ่งช่วงของฟอร์ม: เลขลำดับ + ชื่อช่วง แล้วตามด้วยช่องที่เกี่ยวข้องกัน */
function Phase({ n, title, note, children }: { n: number; title: string; note?: string; children: ReactNode }) {
  const id = `phase-${n}`;
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="mb-5">
        <h2 id={id} className="flex items-center gap-2.5 text-[18px] font-bold">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-[14px] text-primary-foreground">{n}</span>
          {title}
        </h2>
        {note && <p className="mt-1 pl-[38px] text-[14px] text-muted-foreground">{note}</p>}
      </div>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

/** ป้ายชื่ออยู่เหนือช่องและชิดช่องของตัวเอง ข้อความแจ้งอยู่ใต้ช่องนั้นเลย */
function Row({ id, label, aside, help, error, group, children }: { id: string; label: string; aside?: ReactNode; help?: string; error?: string; group?: boolean; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        {group ? <span className="text-[14.5px] font-semibold">{label}</span> : <label htmlFor={id} className="text-[14.5px] font-semibold">{label}</label>}
        {aside && <span className="text-[13px] text-muted-foreground">{aside}</span>}
      </div>
      {children}
      <div id={`${id}-note`}>
        {error ? <p className="mt-1.5 text-[14px] font-medium text-destructive">{error}</p> : help && <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{help}</p>}
      </div>
    </div>
  );
}

function ProfessionField({ value, open, onOpen, onClose, onChange }: { value: string[]; open: boolean; onOpen: () => void; onClose: () => void; onChange: (v: string[]) => void }) {
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  if (!open)
    return (
      <div id="cProfs" tabIndex={-1} className="flex flex-wrap gap-2 outline-none">
        {value.map((id) => {
          const p = professionById(id);
          return p ? (
            <span key={id} className={cn(pill, pillOn, "pl-1.5 pr-1.5")}>
              <ProfessionIcon p={p} size={24} /> {p.label}
              <button type="button" aria-label={`เอา${p.label}ออก`} onClick={() => toggle(id)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-primary/20"><X className="h-3.5 w-3.5" /></button>
            </span>
          ) : null;
        })}
        <button type="button" onClick={onOpen} className={cn(pill, pillOff)}><Plus className="h-4 w-4" /> {value.length ? "เปลี่ยนหรือเพิ่ม" : "เลือกอาชีพ"}</button>
      </div>
    );
  return (
    <div id="cProfs" tabIndex={-1} role="group" aria-label="เลือกอาชีพ" className="outline-none">
      <div className="flex flex-wrap gap-2">
        {PROFESSIONS.map((p) => {
          const on = value.includes(p.id);
          return (
            <button key={p.id} type="button" aria-pressed={on} disabled={!on && value.length >= 3} onClick={() => toggle(p.id)} className={cn(pill, "pl-1.5 disabled:opacity-40", on ? pillOn : pillOff)}>
              <ProfessionIcon p={p} size={24} /> {p.short}
            </button>
          );
        })}
      </div>
      {value.length > 0 && <button type="button" onClick={onClose} className="mt-3 text-[14px] font-semibold text-primary hover:underline">เสร็จแล้ว</button>}
    </div>
  );
}

function ImageField({ d, busy, error, fileRef, onPick, onRemove }: { d: Draft; busy: boolean; error: string | null; fileRef: React.RefObject<HTMLInputElement | null>; onPick: (f?: File | null) => Promise<void>; onRemove: () => void }) {
  const open = () => fileRef.current?.click();
  return (
    <div>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT.join(",")} className="sr-only" tabIndex={-1} aria-label="เลือกรูปผลลัพธ์" onChange={(e) => { void onPick(e.target.files?.[0]); e.target.value = ""; }} />
      {d.image ? (
        <div className="flex items-center gap-3 rounded-xl border border-border p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.image} alt="รูปที่แนบ" className="h-16 w-28 rounded-lg bg-background object-contain" />
          <span className="min-w-0 flex-1 text-[14.5px] font-medium">แนบรูปแล้ว</span>
          <Button size="sm" variant="ghost" onClick={open}>เปลี่ยนรูป</Button>
          <button type="button" onClick={onRemove} aria-label="ลบรูป" className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-destructive"><X className="h-4 w-4" /></button>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void onPick(e.dataTransfer.files?.[0]); }}
          disabled={busy}
          className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-dashed border-muted-foreground/40 px-3.5 py-2.5 text-left transition-colors hover:border-primary"
        >
          {busy ? <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" /> : <ImagePlus className="h-5 w-5 shrink-0 text-primary" />}
          <span className="min-w-0">
            <span className="block text-[14.5px] font-medium">{busy ? "กำลังย่อและอัปโหลดรูป…" : d.type === "extension" ? "แนบภาพตอนใช้งานจริง (ไม่บังคับ)" : "แนบรูปผลลัพธ์ (ไม่บังคับ)"}</span>
            {!busy && <span className="block text-[13px] text-muted-foreground">เลือกไฟล์ ลากมาวาง หรือกดวางจากคลิปบอร์ด</span>}
          </span>
        </button>
      )}
      {error && <p role="alert" className="mt-1.5 text-[14px] font-medium text-destructive">{error}</p>}
    </div>
  );
}
