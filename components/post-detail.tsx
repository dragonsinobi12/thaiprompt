"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Bookmark, BookmarkCheck, ExternalLink, Flag, FlaskConical, Heart, Maximize2, Pencil, Share2, Sparkles, Star, Trash2 } from "lucide-react";
import type { PostComment, PostView, TestEvidence } from "@/lib/data";
import { diffLabel, thaiDate } from "@/lib/format";
import { professionById } from "@/lib/professions";
import { apiFetch } from "@/lib/client/api";
import { useApp, usePatched } from "@/lib/store";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/lib/features";
import { DemoBadge } from "@/components/demo-badge";
import { Avatar } from "@/components/avatar";
import { CopyButton } from "@/components/copy-button";
import { PostCover } from "@/components/post-cover";
import { ImageLightbox } from "@/components/image-lightbox";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TYPE_META } from "@/components/type-meta";

const panel = "glass rounded-3xl p-5 sm:p-7";

/** ทำตัวคั่น """ และช่องให้เติม [ ... ] ให้เด่น ส่วนที่เหลือแสดงตามปกติ */
function renderBody(body: string) {
  return body.split(/("""|\[[^\]\n]{1,60}\])/g).map((s, i) =>
    s === '"""' ? (
      <span key={i} className="text-muted-foreground/50">{s}</span>
    ) : /^\[.*\]$/.test(s) ? (
      <mark key={i} className="rounded bg-primary/15 px-1 text-primary">{s}</mark>
    ) : (
      <Fragment key={i}>{s}</Fragment>
    ),
  );
}

export function BackLink({ href = "/", label = "กลับไปหน้ารายการ" }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4" /> {label}
    </Link>
  );
}

/** หลักฐานว่า Prompt นี้ใช้ได้จริง: รุ่น AI วันที่ ข้อความที่ส่ง และคำตอบเต็มโดยไม่ตัดแต่ง */
function EvidencePanel({ e }: { e: TestEvidence }) {
  const box = "mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-border bg-background/60 p-4 font-sans text-[14px] leading-7";
  return (
    <section aria-labelledby="ev-h" className="mt-6 rounded-2xl border border-type-prompt/40 bg-type-prompt/5 p-4 sm:p-5">
      <h2 id="ev-h" className="flex items-center gap-2 text-[15px] font-bold"><FlaskConical className="h-4 w-4 text-type-prompt" /> ผลทดสอบจริง</h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        ทดสอบกับ <b className="text-foreground">{e.model}</b> เมื่อ {thaiDate(e.at)} จำนวน 1 ครั้ง คำตอบของคุณอาจต่างไปตามข้อมูลที่ใส่และรุ่นของ AI
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer text-[14px] font-semibold text-primary">ข้อความที่ส่งให้ AI (เติมข้อมูลสมมติแล้ว)</summary>
        <pre className={box}>{e.prompt}</pre>
      </details>
      <details className="mt-2" open>
        <summary className="cursor-pointer text-[14px] font-semibold text-primary">คำตอบที่ได้ ไม่ตัดแต่ง</summary>
        <pre className={box}>{e.answer}</pre>
      </details>
    </section>
  );
}

const REPORT_REASONS: [string, string][] = [
  ["illegal", "อาจผิดกฎหมาย"],
  ["pii", "มีข้อมูลส่วนบุคคล"],
  ["sexual", "ลามกอนาจาร"],
  ["harassment", "คุกคาม/สร้างความเกลียดชัง"],
  ["spam", "สแปม/โฆษณา"],
  ["copyright", "ละเมิดลิขสิทธิ์"],
  ["wrong_category", "ผิดหมวด/เนื้อหาไม่ตรง"],
  ["other", "อื่น ๆ"],
];

export function PostDetail({ initial, isAdmin, evidence }: { initial: PostView; isAdmin: boolean; evidence?: TestEvidence | null }) {
  const p = usePatched(initial);
  const { toggleBookmark, rate, user, openGate, toast, requireLogin } = useApp();
  const router = useRouter();
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("illegal");
  const [detail, setDetail] = useState("");
  const [hover, setHover] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const realImage = p.image && !imgFailed ? p.image : null;

  /** ถูกใจคอมเมนต์ / กดซ้ำเพื่อยกเลิก (อัปเดตทันที แล้วใช้ค่าจริงจากเซิร์ฟเวอร์) */
  const likeComment = async (c: PostComment) => {
    if (!requireLogin("การกดถูกใจความคิดเห็น")) return;
    const flip = (list: PostComment[] | null, liked: boolean, likes: number) => list?.map((x) => (x.id === c.id ? { ...x, liked, likes } : x)) ?? list;
    setComments((l) => flip(l, !c.liked, (c.likes ?? 0) + (c.liked ? -1 : 1)));
    try {
      const r = await apiFetch<{ liked: boolean; likes: number }>(`/api/comments/${c.id}/like`, { method: "POST", body: {} });
      setComments((l) => flip(l, r.liked, r.likes));
    } catch {
      setComments((l) => flip(l, !!c.liked, c.likes ?? 0));
    }
  };

  const loadComments = () => apiFetch<PostComment[]>(`/api/posts/${p.id}/comments`, { quiet: true }).then(setComments).catch(() => setComments([]));

  useEffect(() => {
    void loadComments();
    if (p.status === "published") void apiFetch(`/api/posts/${p.id}/view`, { method: "POST", quiet: true }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.id]);

  const meta = TYPE_META[p.type];
  const isExt = p.type === "extension";
  const canEdit = p.mine || isAdmin;
  const profs = p.professions.map(professionById).filter(Boolean);

  const Stat = ({ v, l }: { v: string | number; l: string }) => (
    <div className="rounded-2xl border border-border bg-background/40 px-4 py-3">
      <b className="block font-display text-2xl leading-tight">{v}</b>
      <small className="text-xs text-muted-foreground">{l}</small>
    </div>
  );

  const send = async () => {
    if (!requireLogin("การแสดงความคิดเห็น")) return;
    setSending(true);
    try {
      const r = await apiFetch<{ status: string }>(`/api/posts/${p.id}/comments`, { body: { text: comment } });
      setComment("");
      toast(r.status === "pending" ? "ความคิดเห็นของคุณรอผู้ดูแลตรวจก่อนแสดง" : "เพิ่มความคิดเห็นแล้ว");
      await loadComments();
    } catch {}
    setSending(false);
  };

  const remove = async () => {
    if (!window.confirm("ลบโพสต์นี้? ผู้อื่นจะไม่เห็นโพสต์นี้อีก")) return;
    try {
      await apiFetch(`/api/posts/${p.id}`, { method: "DELETE" });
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
      <BackLink />
      {p.status !== "published" && (
        <div role="status" className="mb-4 max-w-[860px] rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm">
          <div className="mb-1 flex items-center gap-2"><StatusBadge status={p.status} /> <b>เฉพาะคุณ{isAdmin ? "และผู้ดูแล" : ""}ที่เห็นโพสต์นี้</b></div>
          {p.status === "pending" && <p className="text-muted-foreground">ระบบคัดกรองพบประเด็นที่ต้องให้ผู้ดูแลตรวจก่อนเผยแพร่ ปกติใช้เวลาไม่เกิน 1-2 วัน</p>}
          {p.rejectReason && <p className="mt-1"><b>เหตุผลจากผู้ดูแล:</b> {p.rejectReason}</p>}
          {!!p.moderation?.reasons.length && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-muted-foreground">
              {p.moderation.reasons.map((r, i) => (
                <li key={i}>{r.label}{r.law ? ` — ${r.law}` : ""}{r.excerpt ? ` (“${r.excerpt}”)` : ""}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <article className={cn(panel, "w-full max-w-[860px] overflow-hidden !p-0")}>
        {realImage ? (
          // รูปผลลัพธ์จริง: แสดงทั้งรูปตามสัดส่วนจริง (ไม่ครอป) กดเพื่อดูเต็มจอ
          <figure className="relative bg-[#0c100f]">
            <button type="button" onClick={() => setZoom(true)} className="group block w-full cursor-zoom-in" aria-label="ดูรูปผลลัพธ์แบบเต็มจอ">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={realImage} alt={`ตัวอย่างผลลัพธ์: ${p.title}`} onError={() => setImgFailed(true)} className="mx-auto block h-auto max-h-[78vh] w-auto max-w-full" />
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-black/60 p-2 text-[12px] font-medium text-white opacity-90 transition-opacity group-hover:opacity-100 sm:bottom-3 sm:right-3 sm:px-3 sm:py-1.5">
                <Maximize2 className="h-3.5 w-3.5" /> <span className="hidden sm:inline">ดูเต็มจอ</span>
              </span>
            </button>
          </figure>
        ) : (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-secondary sm:aspect-[16/7]">
            <PostCover post={{ ...p, image: null }} priority showSnippet={false} />
            <div className="absolute inset-0 bg-gradient-to-t from-card/40 via-transparent to-transparent" />
            <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[11.5px] font-medium text-white">
              ภาพประกอบหมวด {p.cat} · ผู้เขียนไม่ได้แนบรูปผลลัพธ์
            </span>
          </div>
        )}
        {zoom && realImage && <ImageLightbox src={realImage} alt={`ตัวอย่างผลลัพธ์: ${p.title}`} onClose={() => setZoom(false)} />}
        <div className="p-5 sm:p-7">
          <div className="relative mb-2 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 py-0.5 text-[11.5px] font-bold tracking-wide", meta.text)}>
              <meta.Icon className="h-3 w-3" /> {meta.label}
            </span>
            {p.type === "ai" && <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[11.5px] text-muted-foreground">เนื้อหาโดยทีมงาน</span>}
            <span className="ml-auto flex gap-1">
              <Button variant="ghost" size="icon" onClick={share} aria-label="แชร์"><Share2 className="h-4 w-4" /></Button>
              {canEdit && (
                <>
                  <Button variant="ghost" size="icon" onClick={() => router.push(`/create?edit=${p.id}`)} aria-label="แก้ไขโพสต์"><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={remove} aria-label="ลบโพสต์"><Trash2 className="h-4 w-4" /></Button>
                </>
              )}
              {!p.mine && p.status === "published" && (
                <Button variant="ghost" size="icon" onClick={() => requireLogin("การรายงานโพสต์") && setReportOpen(true)} aria-label="รายงานโพสต์"><Flag className="h-4 w-4" /></Button>
              )}
            </span>
          </div>
          <h1 className="font-display text-[clamp(24px,3.6vw,34px)] font-bold leading-tight tracking-tight">{p.title}</h1>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-accent/12 px-2.5 py-0.5 text-xs font-medium text-accent">#{p.ai}</span>
            <span className="rounded-full bg-pink-500/12 px-2.5 py-0.5 text-xs font-medium text-pink-700 dark:text-pink-300">#{p.cat}</span>
            {profs.map((x) => <span key={x!.id} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">{x!.label}</span>)}
          </div>

          <div className="my-5 flex items-center gap-3 border-y border-border py-4">
            <Link href={p.author.handle ? `/u/${p.author.handle}` : "#"} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={p.author.name} src={p.author.image} frame={p.author.frame} className="h-11 w-11" />
              <div className="min-w-0">
                <b className="flex flex-wrap items-center gap-1.5 text-[15px]">
                  {p.author.name}
                  {p.author.official ? <BadgeCheck className="h-4 w-4 text-primary" aria-label="บัญชีทางการ" /> : <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-bold text-primary">Lv.{p.author.level}</span>}
                  {p.author.demo && <DemoBadge long />}
                </b>
                <small className="text-xs text-muted-foreground">เผยแพร่ {thaiDate(p.createdAt)}{p.updatedAt > p.createdAt && ` · อัปเดต ${thaiDate(p.updatedAt)}`}</small>
              </div>
            </Link>
            <Button variant={p.bookmarked ? "soft" : "outline"} size="sm" aria-pressed={p.bookmarked} disabled={p.status !== "published"} onClick={() => void toggleBookmark(p)}>
              {p.bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {p.bookmarked ? "บันทึกแล้ว" : "บันทึก"}
            </Button>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {p.type !== "ai" && (<><Stat v={p.votes ? p.rating.toFixed(1) : "–"} l="คะแนนเฉลี่ย" /><Stat v={p.votes} l="คนให้คะแนน" /></>)}
            {!isExt && <Stat v={p.copies.toLocaleString()} l="ครั้งที่คัดลอก" />}
            <Stat v={comments?.length ?? p.commentCount} l="ความคิดเห็น" />
          </div>

          {isExt ? (
            <>
              <p className="mb-4 whitespace-pre-line text-[15px] leading-7">{p.body}</p>
              <p className="mb-5 rounded-2xl bg-type-ext/10 px-4 py-3 text-[13.5px] text-muted-foreground">
                <b className="text-foreground">Skill คืออะไร</b> ชุดคำสั่งและไฟล์ประกอบที่ติดตั้งให้ AI ครั้งเดียว จากนั้น AI จะเรียกใช้เองเมื่องานตรงกับ Skill โดยไม่ต้องวาง Prompt ซ้ำ
              </p>
              <h3 className="mb-2 text-[15px] font-semibold">ข้อดีโดยสรุป</h3>
              <ul className="mb-5 space-y-1.5 text-[14.5px]">{p.pros.map((x) => <li key={x} className="flex gap-2"><span className="text-type-prompt">✓</span>{x}</li>)}</ul>
              {!!p.cons.length && (<>
                <h3 className="mb-2 text-[15px] font-semibold">ข้อจำกัดที่ควรรู้</h3>
                <ul className="mb-5 space-y-1.5 text-[14.5px]">{p.cons.map((x) => <li key={x} className="flex gap-2"><span className="text-destructive">!</span>{x}</li>)}</ul>
              </>)}
              <h3 className="mb-2 text-[15px] font-semibold">วิธีติดตั้งแบบง่าย</h3>
              <ol className="mb-5 space-y-2">
                {p.steps.map((x, i) => (
                  <li key={i} className="flex gap-3 text-[14.5px]"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-type-ext/15 text-xs font-bold text-type-ext">{i + 1}</span>{x}</li>
                ))}
              </ol>
              <div className="mb-4 flex items-center gap-2 text-[12.5px] text-muted-foreground">
                ความยากติดตั้ง
                <span className="inline-flex gap-1">{[1, 2, 3].map((i) => <span key={i} className={cn("h-[7px] w-[7px] rounded-full", i <= (p.difficulty ?? 1) ? "bg-type-ext" : "bg-border")} />)}</span>
                {diffLabel(p.difficulty ?? undefined)}
              </div>
              {p.link && (
                <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-b from-primary to-primary/80 px-5 text-sm font-semibold text-primary-foreground btn-glow">
                  เปิดหน้า Skill หรือคู่มือทางการ <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <p className="mt-3 text-[12.5px] text-muted-foreground">
                ลิงก์ปลายทาง: <span className="font-mono">{p.link ? new URL(p.link).hostname : "-"}</span> — ThaiPrompt เป็นผู้รวบรวมคำแนะนำ ไม่ใช่ผู้พัฒนา Skill บาง Skill มีโค้ดที่ AI สั่งรันได้ โปรดอ่านไฟล์และตรวจสอบผู้พัฒนาก่อนติดตั้งทุกครั้ง
              </p>
            </>
          ) : (
            <>
              <div className="relative mb-5">
                <div aria-hidden className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-primary/20 via-transparent to-accent/20 blur-2xl" />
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
                      <span className="ml-auto text-[11.5px] text-muted-foreground">แทนค่าในช่อง <mark className="rounded bg-primary/15 px-1 text-primary">[ ]</mark> ก่อนใช้</span>
                    </div>
                    <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words px-6 py-5 font-sans text-[16px] leading-8 text-foreground">{renderBody(p.body)}</pre>
                  </div>
                </div>
              </div>
              <CopyButton post={p} label="คัดลอก Prompt" size="lg" />
              {evidence ? <EvidencePanel e={evidence} /> : p.type === "prompt" && (
                <p className="mt-4 text-[13px] text-muted-foreground">ยังไม่มีบันทึกผลทดสอบของ Prompt นี้ ผู้เขียนแนะนำให้ใช้กับ {p.ai}</p>
              )}
            </>
          )}

          {p.type !== "ai" && p.status === "published" && !p.mine && (
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-background/40 px-4 py-3">
              <span className="text-[13.5px] font-semibold">ให้คะแนนเนื้อหานี้</span>
              <span className="inline-flex gap-0.5" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onMouseEnter={() => setHover(n)} onClick={() => void rate(p.id, n)} aria-label={`${n} ดาว`} className="p-0.5 text-gold transition-transform hover:scale-125">
                    <Star className={cn("h-6 w-6", n <= (hover || p.myRating) ? "fill-current" : "opacity-35")} />
                  </button>
                ))}
              </span>
              <span className="text-[12.5px] text-muted-foreground">{p.myRating ? `คุณให้ ${p.myRating} ดาว (เปลี่ยนได้)` : "คะแนนของคุณช่วยจัดอันดับให้ผู้ใช้คนอื่น"}</span>
            </div>
          )}
        </div>
      </article>

      <section className={cn(panel, "mt-5 w-full max-w-[860px]")} aria-labelledby="cmt-h">
        <h2 id="cmt-h" className="mb-4 font-display text-lg font-bold">ความคิดเห็น ({comments?.length ?? p.commentCount})</h2>
        {comments === null ? (
          <div className="h-16 animate-pulse rounded-2xl bg-secondary/60" />
        ) : comments.length ? (
          <div className="space-y-4">
            {comments.map((c) => (
              <div key={c.id} className="flex gap-3">
                <Avatar name={c.who} src={c.image} frame={c.frame} />
                <div className="min-w-0 flex-1">
                  <Link href={`/u/${c.handle}`} className="text-sm font-bold hover:underline">{c.who}</Link> {c.demo && <DemoBadge className="align-middle" />} <time className="ml-1.5 text-xs text-muted-foreground">{c.at}</time>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-[14.5px] text-foreground/85">{c.text}</p>
                  {FEATURES.commentLikes && !c.at.includes("รอตรวจ") && (
                    <button
                      type="button"
                      onClick={() => void likeComment(c)}
                      aria-pressed={!!c.liked}
                      aria-label={c.liked ? "ยกเลิกถูกใจความคิดเห็นนี้" : "ถูกใจความคิดเห็นนี้"}
                      className={cn(
                        "-ml-1.5 mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[12.5px] font-medium transition-colors",
                        c.liked ? "text-rose-500" : "text-muted-foreground hover:text-rose-500",
                      )}
                    >
                      <Heart className={cn("h-3.5 w-3.5 transition-transform", c.liked && "scale-110 fill-current")} />
                      {c.likes ? c.likes : "ถูกใจ"}
                    </button>
                  )}
                </div>
                {(c.mine || isAdmin) && (
                  <button
                    onClick={async () => {
                      await apiFetch(`/api/comments/${c.id}`, { method: "DELETE" }).catch(() => {});
                      void loadComments();
                    }}
                    aria-label="ลบความคิดเห็น"
                    className="self-start rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">ยังไม่มีความคิดเห็น เป็นคนแรกที่แบ่งปันประสบการณ์การใช้ได้เลย</p>
        )}
        {user ? (
          p.status === "published" && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Avatar name={user.name} src={user.image} />
              <textarea
                value={comment}
                maxLength={1000}
                onChange={(e) => setComment(e.target.value)}
                placeholder="เล่าว่าคุณใช้กับงานอะไร และปรับอะไรเพิ่ม (ห้ามใส่ข้อมูลส่วนตัว เช่น เบอร์โทร)"
                aria-label="เขียนความคิดเห็น"
                className="min-h-[64px] flex-1 resize-y rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              />
              <Button className="self-end sm:self-auto" onClick={send} disabled={comment.trim().length < 2 || sending}>ส่ง</Button>
            </div>
          )
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            เข้าสู่ระบบเพื่อแสดงความคิดเห็น
            <div className="mt-2.5"><Button size="sm" onClick={() => openGate("การแสดงความคิดเห็น")}>เข้าสู่ระบบ</Button></div>
          </div>
        )}
      </section>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="รายงานโพสต์นี้" description="ผู้ดูแลจะตรวจสอบตามแนวทางชุมชนและกฎหมาย ผู้โพสต์จะไม่ทราบว่าใครเป็นผู้รายงาน">
        <div className="grid gap-2 sm:grid-cols-2">
          {REPORT_REASONS.map(([k, l]) => (
            <label key={k} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-sm", reason === k ? "border-primary bg-primary/10" : "border-border")}>
              <input type="radio" name="reason" value={k} checked={reason === k} onChange={() => setReason(k)} className="accent-[hsl(var(--primary))]" /> {l}
            </label>
          ))}
        </div>
        <textarea value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={500} placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)" className="mt-3 min-h-[70px] w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary" />
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setReportOpen(false)}>ยกเลิก</Button>
          <Button onClick={submitReport}>ส่งรายงาน</Button>
        </div>
      </Modal>
    </>
  );
}
