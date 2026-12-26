"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bookmark, BookmarkCheck, Check, ExternalLink, Flag, FlaskConical, Minus, Pencil, Share2, Star, Trash2 } from "lucide-react";
import type { PostView, TestEvidence } from "@/lib/data";
import { diffLabel, hasPlaceholder, thaiDate } from "@/lib/format";
import { professionById } from "@/lib/professions";
import { apiFetch } from "@/lib/client/api";
import { openingFor } from "@/lib/client/opening-post";
import { forgetLists } from "@/lib/client/use-posts";
import { useApp, usePatched } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DemoBadge } from "@/components/demo-badge";
import { Avatar } from "@/components/avatar";
import { BackLink } from "@/components/back-link";
import { CopyButton } from "@/components/copy-button";
import { PostComments } from "@/components/post-comments";
import { PostPicture } from "@/components/post-picture";
import { PostTags } from "@/components/post-tags";
import { StatusBadge } from "@/components/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TitleText } from "@/components/title-text";
import { TYPE_META } from "@/components/type-meta";

export const POST_TITLE = "font-display text-[clamp(25px,3.4vw,34px)] font-bold leading-[1.35] tracking-tight";
const H2 = "text-[18px] font-bold";

/** ทำตัวคั่น """ และช่องให้เติม [ ... ] ให้เด่น ส่วนที่เหลือแสดงตามปกติ */
function renderBody(body: string) {
  return body.split(/("""|\[[^\]\n]{1,60}\])/g).map((s, i) =>
    s === '"""' ? (
      <span key={i} className="text-muted-foreground/60">{s}</span>
    ) : /^\[.*\]$/.test(s) ? (
      <mark key={i} className="rounded bg-primary/15 px-1 text-primary">{s}</mark>
    ) : (
      <Fragment key={i}>{s}</Fragment>
    ),
  );
}

/** หลักฐานว่า Prompt นี้ใช้ได้จริง: รุ่น AI วันที่ ข้อความที่ส่ง และคำตอบเต็มโดยไม่ตัดแต่ง */
function EvidencePanel({ e }: { e: TestEvidence }) {
  const box = "mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-background p-4 font-sans text-[15px] leading-7";
  const sum = "flex min-h-9 cursor-pointer items-center text-[14.5px] font-semibold text-primary";
  return (
    <section aria-labelledby="ev-h" className="mt-10">
      <h2 id="ev-h" className={cn(H2, "flex items-center gap-2")}><FlaskConical className="h-[18px] w-[18px] text-primary" /> ผลทดสอบจริง</h2>
      <p className="mt-1 text-[14.5px] text-muted-foreground">
        ทดสอบกับ <b className="font-semibold text-foreground">{e.model}</b> เมื่อ {thaiDate(e.at)} จำนวน 1 ครั้ง คำตอบของคุณอาจต่างไปตามข้อมูลที่ใส่และรุ่นของ AI
      </p>
      <details className="mt-3">
        <summary className={sum}>ข้อความที่ส่งให้ AI (เติมข้อมูลสมมติแล้ว)</summary>
        <pre className={box}>{e.prompt}</pre>
      </details>
      <details className="mt-1" open>
        <summary className={sum}>คำตอบที่ได้ ไม่ตัดแต่ง</summary>
        <pre className={box}>{e.answer}</pre>
      </details>
    </section>
  );
}

function Bullets({ title, items, icon }: { title: string; items: string[]; icon: ReactNode }) {
  if (!items.length) return null;
  return (
    <div>
      <h2 className={H2}>{title}</h2>
      <ul className="mt-2 space-y-1.5 text-[15.5px] leading-7">{items.map((x) => <li key={x} className="flex gap-2.5"><span className="mt-[5px] shrink-0">{icon}</span>{x}</li>)}</ul>
    </div>
  );
}

/** โพสต์สกิลเสริม AI: ช่วยอะไร → ติดตั้งอย่างไร → ลิงก์ → ข้อดี/ข้อจำกัด */
function SkillBody({ p }: { p: PostView }) {
  const host = p.link ? new URL(p.link).hostname : null;
  return (
    <>
      <p className="mt-6 whitespace-pre-line text-[17px] leading-8">{p.body}</p>
      <section aria-labelledby="ins-h" className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="ins-h" className={H2}>วิธีติดตั้งแบบง่าย</h2>
          <p className="text-[14px] text-muted-foreground">ความยาก: {diffLabel(p.difficulty ?? undefined)}</p>
        </div>
        <ol className="mt-4 space-y-3">
          {p.steps.map((x, i) => (
            <li key={i} className="flex gap-3 text-[15.5px] leading-7"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary text-[14px] font-semibold">{i + 1}</span><span className="min-w-0 break-words">{x}</span></li>
          ))}
        </ol>
        {p.link && (
          <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className={buttonVariants({ size: "lg", className: "mt-5" })}>
            เปิดหน้า Skill หรือคู่มือทางการ <ExternalLink className="h-4 w-4" />
          </a>
        )}
        <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
          {host && <>ลิงก์ไปที่ {host} </>}ThaiPrompt รวบรวมคำแนะนำ ไม่ได้เป็นผู้พัฒนา Skill บางตัวมีโค้ดที่ AI รันได้ แนะนำให้เปิดอ่านไฟล์และดูว่าใครเป็นผู้พัฒนาก่อนติดตั้ง
        </p>
      </section>
      {(p.pros.length > 0 || p.cons.length > 0) && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <Bullets title="ข้อดีโดยสรุป" items={p.pros} icon={<Check className="h-[18px] w-[18px] text-primary" />} />
          <Bullets title="ข้อจำกัดที่ควรรู้" items={p.cons} icon={<Minus className="h-[18px] w-[18px] text-muted-foreground" />} />
        </div>
      )}
      <p className="mt-8 rounded-xl bg-secondary px-4 py-3 text-[14.5px] leading-relaxed text-muted-foreground">
        <b className="font-semibold text-foreground">Skill คืออะไร</b> ชุดคำสั่งและไฟล์ประกอบที่ติดตั้งให้ AI ครั้งเดียว จากนั้น AI จะเรียกใช้เองเมื่องานตรงกับ Skill โดยไม่ต้องวาง Prompt ซ้ำ
      </p>
    </>
  );
}

const REPORT_REASONS: [string, string][] = [
  ["illegal", "อาจผิดกฎหมาย"],
  ["pii", "มีข้อมูลส่วนบุคคล"],
  ["sexual", "ลามกอนาจาร"],
  ["harassment", "คุกคามหรือสร้างความเกลียดชัง"],
  ["spam", "สแปมหรือโฆษณา"],
  ["copyright", "ละเมิดลิขสิทธิ์"],
  ["wrong_category", "ผิดหมวดหรือเนื้อหาไม่ตรง"],
  ["other", "อื่น ๆ"],
];

/**
 * หน้าโพสต์ เรียงตามลำดับที่ผู้อ่านใช้: ชื่อ → รูปผลลัพธ์ → Prompt พร้อมปุ่มคัดลอก (อยู่ในจอแรก) → ผลทดสอบ → คะแนน → ความคิดเห็น
 */
export function PostDetail({ initial, isAdmin, evidence }: { initial: PostView; isAdmin: boolean; evidence?: TestEvidence | null }) {
  const p = usePatched(initial);
  const { toggleBookmark, rate, user, toast, requireLogin } = useApp();
  const router = useRouter();
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("illegal");
  const [detail, setDetail] = useState("");
  const [hover, setHover] = useState(0);

  useEffect(() => {
    if (p.status === "published") void apiFetch(`/api/posts/${p.id}/view`, { method: "POST", quiet: true }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.id]);

  const meta = TYPE_META[p.type];
  const isExt = p.type === "extension";
  const live = p.status === "published";
  const profs = p.professions.map((id) => professionById(id)?.label).filter(Boolean);

  const remove = async () => {
    if (!window.confirm("ลบโพสต์นี้? ผู้อื่นจะไม่เห็นโพสต์นี้อีก")) return;
    try {
      await apiFetch(`/api/posts/${p.id}`, { method: "DELETE" });
      forgetLists();
      toast("ลบโพสต์แล้ว");
      router.push(user ? `/u/${user.handle}` : "/");
      router.refresh();
    } catch {}
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("คัดลอกลิงก์แล้ว");
      }
    } catch {}
  };

  const submitReport = async () => {
    try {
      const r = await apiFetch<{ created: boolean }>(`/api/posts/${p.id}/report`, { body: { reason, detail: detail || undefined } });
      toast(r.created ? "ส่งรายงานให้ผู้ดูแลแล้ว ขอบคุณที่ช่วยดูแลชุมชน" : "คุณเคยรายงานโพสต์นี้แล้ว");
      setReportOpen(false);
      setDetail("");
    } catch {}
  };

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        {/* มาจากการ์ดในเว็บ → กลับไปตำแหน่งเดิมในรายการ ไม่ต้องเลื่อนหาใหม่ */}
        <BackLink
          className=""
          label="กลับไปหน้ารายการ"
          onClick={(e) => {
            if (!openingFor(p.id) || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            router.back();
          }}
        />
        <span className="-mr-2 flex">
          <Button variant="ghost" size="icon" onClick={() => void share()} aria-label="แชร์" title="แชร์"><Share2 className="h-[18px] w-[18px]" /></Button>
          {(p.mine || isAdmin) && (
            <>
              <Button variant="ghost" size="icon" onClick={() => router.push(`/create?edit=${p.id}`)} aria-label="แก้ไขโพสต์" title="แก้ไขโพสต์"><Pencil className="h-[18px] w-[18px]" /></Button>
              <Button variant="ghost" size="icon" onClick={() => void remove()} aria-label="ลบโพสต์" title="ลบโพสต์"><Trash2 className="h-[18px] w-[18px]" /></Button>
            </>
          )}
          {!p.mine && live && (
            <Button variant="ghost" size="icon" onClick={() => requireLogin("การรายงานโพสต์") && setReportOpen(true)} aria-label="รายงานโพสต์" title="รายงานโพสต์"><Flag className="h-[18px] w-[18px]" /></Button>
          )}
        </span>
      </div>

      {!live && (
        <div role="status" className="mb-5 rounded-2xl border border-gold/40 bg-gold/10 p-4 text-[14.5px]">
          <div className="mb-1 flex flex-wrap items-center gap-2"><StatusBadge status={p.status} /> <b className="font-semibold">เฉพาะคุณ{isAdmin ? "และผู้ดูแล" : ""}ที่เห็นโพสต์นี้</b></div>
          {p.status === "pending" && <p className="text-muted-foreground">มีบางจุดที่ผู้ดูแลจะช่วยตรวจก่อนเผยแพร่ ปกติใช้เวลาไม่เกิน 1–2 วัน</p>}
          {p.rejectReason && <p className="mt-1"><b className="font-semibold">เหตุผลจากผู้ดูแล:</b> {p.rejectReason}</p>}
          {!!p.moderation?.reasons.length && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-muted-foreground">
              {p.moderation.reasons.map((r, i) => (
                <li key={i}>{r.label}{r.law ? ` (${r.law})` : ""}{r.excerpt ? ` พบคำว่า “${r.excerpt}”` : ""}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <article>
        <h1 className={POST_TITLE}><TitleText>{p.title}</TitleText></h1>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14.5px] text-muted-foreground">
          {p.type !== "prompt" && <span className={cn("inline-flex items-center gap-1.5 font-medium", meta.text)}><meta.Icon className="h-4 w-4" /> {meta.label}</span>}
          <PostTags ai={p.ai} cat={p.cat} large />
          {profs.length > 0 && <span>เหมาะกับ{profs.join(", ")}</span>}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Link href={p.author.handle ? `/u/${p.author.handle}` : "#"} className="group flex min-w-0 flex-1 items-center gap-3">
            <Avatar name={p.author.name} src={p.author.image} frame={p.author.frame} className="h-10 w-10" />
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-1.5 text-[15px] font-semibold group-hover:underline">
                {p.author.name}
                {p.author.official ? <BadgeCheck className="h-4 w-4 text-primary" aria-label="บัญชีทางการ" /> : <span className="text-[13px] font-medium text-muted-foreground">Lv.{p.author.level}</span>}
                {p.author.demo && <DemoBadge long />}
              </span>
              <span className="block text-[13.5px] text-muted-foreground">{thaiDate(p.createdAt)}{p.updatedAt > p.createdAt && ` (อัปเดต ${thaiDate(p.updatedAt)})`}</span>
            </span>
          </Link>
          <Button variant={p.bookmarked ? "soft" : "outline"} size="sm" aria-pressed={p.bookmarked} disabled={!live} onClick={() => void toggleBookmark(p)}>
            {p.bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            {p.bookmarked ? "บันทึกแล้ว" : "บันทึก"}
          </Button>
        </div>

        {p.image && <PostPicture id={p.id} image={p.image} title={p.title} />}

        {isExt ? (
          <SkillBody p={p} />
        ) : (
          <>
            <section aria-label="Prompt" className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between gap-3 border-b border-border py-2.5 pl-5 pr-2.5">
                <p className="min-w-0 text-[14.5px] leading-snug">
                  <b className="font-semibold">{p.type === "ai" ? "เคล็ดลับ" : "Prompt"}</b>
                  {hasPlaceholder(p.body) && <span className="block text-[13.5px] text-muted-foreground sm:ml-3 sm:inline">เติมข้อมูลของคุณในช่อง <span className="text-primary">[ ]</span> ก่อนใช้</span>}
                </p>
                <CopyButton post={p} label={p.type === "ai" ? "คัดลอก" : "คัดลอก Prompt"} />
              </div>
              <pre className="max-h-[34rem] overflow-auto whitespace-pre-wrap break-words px-5 py-5 font-sans text-[16.5px] leading-[1.9]">{renderBody(p.body)}</pre>
            </section>
            {p.copies > 0 && <p className="mt-2 px-1 text-[14px] text-muted-foreground">คัดลอกไปแล้ว {p.copies.toLocaleString()} ครั้ง</p>}
            {evidence ? <EvidencePanel e={evidence} /> : p.type === "prompt" && (
              <p className="mt-3 px-1 text-[14px] text-muted-foreground">Prompt นี้ยังไม่มีบันทึกผลทดสอบ ผู้เขียนแนะนำให้ใช้กับ {p.ai}</p>
            )}
          </>
        )}

        {p.type !== "ai" && live && (
          <section aria-labelledby="rate-h" className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-2xl border border-border px-5 py-4">
            <div>
              <h2 id="rate-h" className="text-[15.5px] font-semibold">{p.mine ? "คะแนนของโพสต์นี้" : p.myRating ? `คุณให้ ${p.myRating} ดาว` : "ใช้แล้วได้ผลดีไหม"}</h2>
              <p className="text-[14px] text-muted-foreground">{p.votes ? `เฉลี่ย ${p.rating.toFixed(1)} จาก ${p.votes.toLocaleString()} คน` : p.mine ? "ยังไม่มีคนให้คะแนน" : "คะแนนของคุณช่วยให้คนอื่นเลือกได้ง่ายขึ้น"}</p>
            </div>
            {!p.mine && (
              <span className="-mx-1 inline-flex" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onMouseEnter={() => setHover(n)} onClick={() => void rate(p.id, n)} aria-label={`${n} ดาว`} className="grid h-11 w-11 place-items-center text-gold">
                    <Star className={cn("h-7 w-7 transition-opacity", n <= (hover || p.myRating) ? "fill-current" : "opacity-50")} />
                  </button>
                ))}
              </span>
            )}
          </section>
        )}
      </article>

      <PostComments postId={p.id} count={p.commentCount} canComment={live} isAdmin={isAdmin} />

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="รายงานโพสต์นี้" description="ผู้ดูแลจะตรวจตามแนวทางชุมชนและกฎหมาย ผู้โพสต์จะไม่ทราบว่าใครเป็นผู้รายงาน">
        <div className="grid gap-2 sm:grid-cols-2">
          {REPORT_REASONS.map(([k, l]) => (
            <label key={k} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-[14.5px]", reason === k ? "border-primary bg-primary/10" : "border-border")}>
              <input type="radio" name="reason" value={k} checked={reason === k} onChange={() => setReason(k)} className="accent-[hsl(var(--primary))]" /> {l}
            </label>
          ))}
        </div>
        <textarea value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={500} placeholder="เล่าเพิ่มเติมได้ (ไม่บังคับ)" aria-label="รายละเอียดเพิ่มเติม" className="mt-3 min-h-[76px] w-full rounded-xl border border-muted-foreground/30 bg-background px-3.5 py-2.5 text-[16px] outline-none focus:border-primary" />
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setReportOpen(false)}>ยกเลิก</Button>
          <Button onClick={() => void submitReport()}>ส่งรายงาน</Button>
        </div>
      </Modal>
    </>
  );
}
