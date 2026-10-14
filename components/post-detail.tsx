"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, BookmarkCheck, ExternalLink, Sparkles, Star } from "lucide-react";
import { AUTHOR_AVATARS } from "@/lib/data";
import { diffLabel } from "@/lib/format";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/avatar";
import { CopyButton } from "@/components/copy-button";
import { SmartImage } from "@/components/smart-image";
import { Button } from "@/components/ui/button";
import { TYPE_META } from "@/components/type-meta";
import { coverFor } from "@/components/post-card";

const panel = "glass rounded-3xl p-5 sm:p-7";
/** ทำตัวคั่น """ ให้จาง ส่วนที่เหลือแสดงตามปกติ */
function renderBody(body: string) {
  return body.split(/(""")/g).map((s, i) =>
    s === '"""' ? <span key={i} className="text-muted-foreground/50">{s}</span> : <Fragment key={i}>{s}</Fragment>,
  );
}

export function BackLink() {
  return (
    <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4" /> กลับไปหน้ารายการ
    </Link>
  );
}

export function PostDetail({ id }: { id: string }) {
  const { getPost, toggleBookmark, rate, myRating, addComment, user, openGate, toast } = useApp();
  const [comment, setComment] = useState("");
  const p = getPost(id);

  if (!p)
    return (
      <div className="py-16 text-center text-muted-foreground">
        <b className="mb-2 block text-lg text-foreground/80">ไม่พบโพสต์</b>
        <BackLink />
      </div>
    );

  const meta = TYPE_META[p.type];
  const my = myRating(p.id);
  const isExt = p.type === "extension";
  const Stat = ({ v, l }: { v: string | number; l: string }) => (
    <div className="rounded-2xl border border-border bg-background/40 px-4 py-3">
      <b className="block font-display text-2xl leading-tight">{v}</b>
      <small className="text-xs text-muted-foreground">{l}</small>
    </div>
  );

  return (
    <>
      <BackLink />
      <article className={panel + " w-full max-w-[860px] overflow-hidden !p-0"}>
        <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[16/5]">
          <SmartImage src={coverFor(p)} alt="" sizes="(max-width: 1180px) 100vw, 900px" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-card/35 via-black/10 to-transparent" />
        </div>
        <div className="p-5 sm:p-7">
          <div className="relative mb-2 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 py-0.5 text-[11.5px] font-bold tracking-wide", meta.text)}>
              <meta.Icon className="h-3 w-3" /> {meta.label}
            </span>
            {p.type === "ai" && (
              <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[11.5px] text-muted-foreground">สร้างโดยระบบ · ตรวจโดยผู้ดูแลแล้ว · {p.date}</span>
            )}
          </div>
          <h1 className="font-display text-[clamp(24px,3.6vw,34px)] font-bold leading-tight tracking-tight">{p.title}</h1>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">#{p.ai}</span>
            <span className="rounded-full bg-pink-500/15 px-2.5 py-0.5 text-xs font-medium text-pink-700 dark:text-pink-300">#{p.cat}</span>
          </div>

          <div className="my-5 flex items-center gap-3 border-y border-border py-4">
            <Avatar name={p.author.name} src={AUTHOR_AVATARS[p.author.handle]} className="h-11 w-11" />
            <div className="min-w-0 flex-1">
              <b className="flex flex-wrap items-center gap-2 text-[15px]">
                {p.author.name}
                {p.author.badge && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-background">{p.author.badge}</span>}
              </b>
              <small className="text-xs text-muted-foreground">
                {p.type === "ai" ? "เนื้อหาที่ระบบรวบรวม ไม่นับคะแนนร่วมกับผลงานสมาชิก" : `เผยแพร่ ${p.date}`}
              </small>
            </div>
            <Button variant={p.bookmarked ? "soft" : "outline"} size="sm" aria-pressed={p.bookmarked} onClick={() => toggleBookmark(p.id)}>
              {p.bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {p.bookmarked ? "บันทึกแล้ว" : "บันทึก"}
            </Button>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {p.type !== "ai" && (<><Stat v={p.rating ? p.rating.toFixed(1) : "–"} l="คะแนนเฉลี่ย" /><Stat v={p.votes} l="คนให้คะแนน" /></>)}
            <Stat v={p.copies.toLocaleString()} l="ครั้งที่คัดลอก" />
            <Stat v={p.comments.length} l="ความคิดเห็น" />
          </div>

          {isExt ? (
            <>
              <p className="mb-5 text-[15px] text-muted-foreground">{p.body}</p>
              <h3 className="mb-2 text-[15px] font-semibold">ข้อดีโดยสรุป</h3>
              <ul className="mb-5 space-y-1.5 text-[14.5px]">{p.pros?.map((x) => <li key={x} className="flex gap-2"><span className="text-type-prompt">✓</span>{x}</li>)}</ul>
              {!!p.cons?.length && (<>
                <h3 className="mb-2 text-[15px] font-semibold">ข้อจำกัดที่ควรรู้</h3>
                <ul className="mb-5 space-y-1.5 text-[14.5px]">{p.cons.map((x) => <li key={x} className="flex gap-2"><span className="text-destructive">!</span>{x}</li>)}</ul>
              </>)}
              <h3 className="mb-2 text-[15px] font-semibold">วิธีติดตั้งแบบง่าย</h3>
              <ol className="mb-5 space-y-2">
                {p.steps?.map((x, i) => (
                  <li key={x} className="flex gap-3 text-[14.5px]"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-type-ext/15 text-xs font-bold text-type-ext">{i + 1}</span>{x}</li>
                ))}
              </ol>
              <div className="mb-4 flex items-center gap-2 text-[12.5px] text-muted-foreground">
                ความยากติดตั้ง
                <span className="inline-flex gap-1">{[1, 2, 3].map((i) => <span key={i} className={cn("h-[7px] w-[7px] rounded-full", i <= (p.difficulty ?? 1) ? "bg-type-ext" : "bg-border")} />)}</span>
                {diffLabel(p.difficulty)}
              </div>
              <Button onClick={() => toast("เดโม — ลิงก์ไปหน้าดาวน์โหลดอย่างเป็นทางการของผู้พัฒนา")}>
                ไปหน้าดาวน์โหลดอย่างเป็นทางการ <ExternalLink className="h-4 w-4" />
              </Button>
              <p className="mt-3 text-[12.5px] text-muted-foreground">ThaiPrompt เป็นผู้รวบรวมคำแนะนำ ไม่ใช่ผู้เผยแพร่ส่วนเสริม โปรดตรวจสอบผู้พัฒนาก่อนติดตั้งทุกครั้ง</p>
            </>
          ) : (
            <>
              {/* กล่อง Prompt เด่น: ขอบไล่สี + เรืองแสง + แถบหัว */}
              <div className="relative mb-5">
                <div aria-hidden className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-primary/25 via-transparent to-accent/25 blur-2xl" />
                <div className="relative rounded-[1.35rem] bg-gradient-to-br from-primary/70 via-primary/20 to-accent/70 p-[1.5px]">
                  <div className="overflow-hidden rounded-[calc(1.35rem-1.5px)] bg-card">
                    <div className="flex items-center gap-3 border-b border-border bg-gradient-to-r from-primary/10 to-accent/10 px-4 py-2.5">
                      <span className="flex gap-1.5" aria-hidden>
                        <i className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
                        <i className="h-2.5 w-2.5 rounded-full bg-gold/80" />
                        <i className="h-2.5 w-2.5 rounded-full bg-primary/80" />
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold tracking-widest text-primary">
                        <Sparkles className="h-3.5 w-3.5" /> PROMPT
                      </span>
                    </div>
                    <div className="relative">
                      <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary to-accent" />
                      <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words px-6 py-5 font-sans text-[16px] leading-8 text-foreground">
                        {renderBody(p.body)}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
              <CopyButton id={p.id} label="คัดลอก Prompt" size="lg" />
            </>
          )}

          {p.type !== "ai" ? (
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-background/40 px-4 py-3">
              <span className="text-[13.5px] font-semibold">ให้คะแนนเนื้อหานี้</span>
              <span className="inline-flex gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => rate(p.id, n)} aria-label={`${n} ดาว`} className="p-0.5 text-gold transition-transform hover:scale-125">
                    <Star className={cn("h-6 w-6", n <= my ? "fill-current" : "opacity-35")} />
                  </button>
                ))}
              </span>
              <span className="text-[12.5px] text-muted-foreground">{my ? `คุณให้ ${my} ดาว` : "คะแนนของคุณช่วยจัดอันดับให้ผู้ใช้คนอื่น"}</span>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-border p-4 text-[13.5px] text-muted-foreground">
              เนื้อหาประเภทนี้ไม่เปิดให้ให้คะแนน เพื่อไม่ให้ปนกับการจัดอันดับผลงานของสมาชิก แต่คุณสามารถส่งข้อเสนอแนะได้ เพื่อนำไปปรับเกณฑ์การคัดเลือกรอบถัดไป
              <div className="mt-3"><Button size="sm" variant="outline" onClick={() => toast("ขอบคุณ — ส่งข้อเสนอแนะให้ผู้ดูแลแล้ว (เดโม)")}>ส่งข้อเสนอแนะ</Button></div>
            </div>
          )}
        </div>
      </article>

      <section className={cn(panel, "mt-5 w-full max-w-[860px]")}>
        <h2 className="mb-4 font-display text-lg font-bold">ความคิดเห็น ({p.comments.length})</h2>
        {p.comments.length ? (
          <div className="space-y-4">
            {p.comments.map((c, i) => (
              <div key={i} className="flex gap-3">
                <Avatar name={c.who} />
                <div className="min-w-0">
                  <b className="text-sm">{c.who}</b> <time className="ml-1.5 text-xs text-muted-foreground">{c.at}</time>
                  <p className="mt-0.5 text-[14.5px] text-foreground/85">{c.text}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">ยังไม่มีความคิดเห็น เป็นคนแรกที่แบ่งปันประสบการณ์การใช้ได้เลย</p>
        )}
        {user ? (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Avatar name={user.name} src={user.image} />
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="เล่าว่าคุณใช้กับงานอะไร และปรับอะไรเพิ่ม" className="min-h-[64px] flex-1 resize-y rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30" />
            <Button className="self-end sm:self-auto" onClick={() => { addComment(p.id, comment); setComment(""); }} disabled={!comment.trim()}>ส่ง</Button>
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            เข้าสู่ระบบเพื่อแสดงความคิดเห็น
            <div className="mt-2.5"><Button size="sm" onClick={() => openGate("การแสดงความคิดเห็น")}>เข้าสู่ระบบใน 1 คลิก</Button></div>
          </div>
        )}
      </section>
    </>
  );
}