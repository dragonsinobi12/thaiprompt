"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Award, Crown, Gift, Loader2, Lock, Medal, Sparkles, Sprout, Trophy } from "lucide-react";
import { LEVELS, levelFor, XP_RULES } from "@/lib/rewards";
import { apiFetch } from "@/lib/client/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DemoBadge } from "@/components/demo-badge";
import { Avatar } from "@/components/avatar";
import { TitleText } from "@/components/title-text";
import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

type Row = { id: string; name: string; handle: string; image: string | null; frame?: string | null; demo?: boolean; points: number; level: number };
type Reward = { id: string; title: string; description: string; kind: string; icon: string; minLevel: number; available: boolean; claim: string | null; sponsor: string | null };

const ICON = { sprout: Sprout, award: Award, sparkles: Sparkles, crown: Crown, gift: Gift } as const;
const CLAIM_LABEL: Record<string, string> = { pending: "รอผู้ดูแลอนุมัติ", approved: "ได้รับแล้ว", fulfilled: "ส่งมอบแล้ว", rejected: "ไม่ได้รับอนุมัติ" };

/** initial* = ข้อมูลที่เซิร์ฟเวอร์เตรียมมาพร้อมหน้า (แสดงได้ทันที ไม่ต้องรอโหลดหลังเปิดหน้า) */
export function RewardsView({ initialRows, initialRewards, initialUserId }: { initialRows?: Row[]; initialRewards?: Reward[]; initialUserId?: string | null } = {}) {
  const { me, user, refreshMe, toast, requireLogin } = useApp();
  const [period, setPeriod] = useState<"week" | "month" | "all">("week");
  const [rows, setRows] = useState<Row[] | null>(initialRows ?? null);
  const [rewards, setRewards] = useState<Reward[] | null>(initialRewards ?? null);
  const skipRows = useRef(!!initialRows);
  const [claiming, setClaiming] = useState<Reward | null>(null);
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (skipRows.current) {
      skipRows.current = false; // อันดับรายสัปดาห์มากับหน้าแล้ว
      return;
    }
    setRows(null);
    // สลับช่วงเวลาเร็ว ๆ: ใช้เฉพาะคำตอบของช่วงที่เลือกอยู่ ไม่ให้คำตอบที่มาช้าทับ
    let current = true;
    const show = (r: Row[]) => current && setRows(r);
    apiFetch<Row[]>(`/api/leaderboard?period=${period}`, { quiet: true }).then(show, () => show([]));
    return () => {
      current = false;
    };
  }, [period]);
  const loadRewards = () => apiFetch<Reward[]>("/api/rewards", { quiet: true }).then(setRewards).catch(() => setRewards([]));
  useEffect(() => {
    // โหลดใหม่เฉพาะเมื่อผู้ใช้ต่างจากตอนที่เซิร์ฟเวอร์เตรียมข้อมูล (เช่น เพิ่งล็อกอิน/ออกจากระบบ)
    if (initialRewards && (user?.id ?? null) === (initialUserId ?? null)) return;
    void loadRewards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const lvl = levelFor(me?.xp ?? 0);

  const claim = async (r: Reward, c?: string) => {
    if (!requireLogin("การรับรางวัล")) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ status: string }>(`/api/rewards/${r.id}/claim`, { body: { contact: c } });
      toast(
        res.status !== "approved"
          ? "ส่งคำขอแล้ว รอผู้ดูแลอนุมัติ"
          : r.id.startsWith("frame-")
            ? `ได้รับ "${r.title}" และใส่ให้แล้ว เปลี่ยนหรือถอดได้ที่หน้าตั้งค่า`
            : `ได้รับ "${r.title}" แล้ว`,
      );
      setClaiming(null);
      setContact("");
      await loadRewards();
      void refreshMe();
    } catch {}
    setBusy(false);
  };

  return (
    <div>
      <h1 className="mb-1.5 font-display text-[clamp(26px,4vw,38px)] font-bold tracking-tight">รางวัล & อันดับ</h1>
      <p className="mb-6 text-[16px] text-muted-foreground">ฝึกเขียน แบ่งปัน Prompt และช่วยดูแลชุมชน แล้วเก็บ XP เพื่อเลื่อนเลเวลและรับรางวัล</p>

      <section aria-label="เลเวล" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          {user ? (
            <div className="min-w-0 flex-1 basis-72">
              <p className="font-display text-[clamp(24px,3vw,30px)] font-bold">Lv.{lvl.level} {lvl.name}</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary">
                <i className="block h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 text-[14.5px] text-muted-foreground">
                <b className="text-foreground">{(me?.xp ?? 0).toLocaleString()} XP</b>
                <span>{lvl.next ? `อีก ${lvl.toNext.toLocaleString()} XP ถึง Lv.${lvl.next.level} ${lvl.next.name}` : "เลเวลสูงสุดแล้ว"}</span>
              </p>
            </div>
          ) : (
            <>
              <div>
                <p className="font-display text-[22px] font-bold">เริ่มเก็บ XP แรกของคุณ</p>
                <p className="mt-0.5 text-[15px] text-muted-foreground">เข้าสู่ระบบ แล้วลองทำโจทย์ฝึกซ้อมหรือแบ่งปัน Prompt สักอัน</p>
              </div>
              <Link href="/login?callbackUrl=%2Frewards" className={buttonVariants()}>เข้าสู่ระบบ</Link>
            </>
          )}
        </div>
        <ol aria-label="เลเวลทั้งหมด" className="no-scrollbar -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1 text-[13px]">
          {LEVELS.map((l) => (
            <li key={l.level} aria-current={user && l.level === lvl.level ? "step" : undefined} className={cn("flex min-w-[104px] flex-1 flex-col rounded-xl px-3 py-2 leading-snug", user && l.level === lvl.level ? "bg-primary/15 ring-1 ring-primary/50" : "bg-secondary/60", !(user && l.level <= lvl.level) && "text-muted-foreground")}>
              <b className="block font-semibold">Lv.{l.level}</b>
              <span className="text-balance"><TitleText>{l.name}</TitleText></span>
              <span className="mt-auto pt-0.5 text-muted-foreground">{l.min.toLocaleString()} XP</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="xp-h" className="mb-10 mt-8">
        <h2 id="xp-h" className="mb-3 font-display text-xl font-bold">วิธีได้รับ XP</h2>
        <ul className="grid gap-x-8 text-[15px] sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(XP_RULES).map(([k, r]) => (
            <li key={k} className="flex items-start justify-between gap-3 border-t border-border py-3">
              <span className="min-w-0">{r.label}{r.dailyCap ? <span className="block text-[13px] text-muted-foreground">ไม่เกินวันละ {r.dailyCap} ครั้ง</span> : null}</span>
              <b className="shrink-0 font-semibold text-primary">+{r.points}</b>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <section aria-labelledby="lb-h">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="lb-h" className="flex items-center gap-2 font-display text-xl font-bold"><Trophy className="h-5 w-5 text-gold" /> อันดับครีเอเตอร์</h2>
            <div className="glass inline-flex rounded-full p-1 text-[13.5px]">
              {([["week", "7 วัน"], ["month", "30 วัน"], ["all", "ตลอดกาล"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setPeriod(k)} aria-pressed={period === k} className={cn("rounded-full px-3 py-1 font-semibold", period === k ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{l}</button>
              ))}
            </div>
          </div>
          <ol className="glass divide-y divide-border overflow-hidden rounded-3xl">
            {rows === null ? (
              <li className="p-6 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></li>
            ) : rows.length === 0 ? (
              <li className="p-6 text-center text-sm text-muted-foreground">ช่วงนี้ยังไม่มีอันดับ มาเป็นคนแรกที่แบ่งปัน Prompt กัน</li>
            ) : (
              rows.map((r, i) => (
                <li key={r.id} className={cn("flex items-center gap-3 px-4 py-3", r.id === user?.id && "bg-primary/10")}>
                  <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full font-display text-sm font-bold", i === 0 ? "bg-yellow-400 text-black" : i === 1 ? "bg-zinc-300 text-black" : i === 2 ? "bg-amber-600 text-white" : "bg-secondary text-muted-foreground")}>
                    {i < 3 ? <Medal className="h-4 w-4" /> : i + 1}
                  </span>
                  <Link href={`/u/${r.handle}`} className="flex min-w-0 flex-1 items-center gap-2.5 hover:underline">
                    <Avatar name={r.name} src={r.image} frame={r.frame} className="h-9 w-9" />
                    <span className="min-w-0"><b className="flex min-w-0 items-center gap-1.5 text-[15px]"><span className="truncate">{r.name}</span>{r.demo && <DemoBadge />}</b><small className="flex gap-x-2.5 text-[13px] text-muted-foreground"><span>Lv.{r.level}</span><span className="truncate">@{r.handle}</span></small></span>
                  </Link>
                  <b className="shrink-0 text-sm text-primary">{r.points.toLocaleString()} XP</b>
                </li>
              ))
            )}
          </ol>
        </section>

        <section aria-labelledby="rw-h">
          <h2 id="rw-h" className="mb-3 flex items-center gap-2 font-display text-xl font-bold"><Gift className="h-5 w-5 text-primary" /> รางวัล</h2>
          <div className="grid gap-3">
            {(rewards ?? []).map((r) => {
              const Icon = ICON[r.icon as keyof typeof ICON] ?? Gift;
              const locked = !user || lvl.level < r.minLevel;
              return (
                <article key={r.id} className="glass flex items-start gap-3 rounded-2xl p-4">
                  <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", r.kind === "sponsored" ? "bg-gold/15 text-gold" : "bg-primary/12 text-primary")}><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="text-[15px]">{r.title}</b>
                      <span className={cn("rounded-full px-2 py-0.5 text-[12.5px] font-medium", r.kind === "sponsored" ? "bg-gold/15 text-gold" : "bg-secondary text-muted-foreground")}>{r.kind === "sponsored" ? "จากผู้สนับสนุน" : "ฟรี"}</span>
                    </div>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">{r.description}</p>
                    <p className="mt-1 text-[13px] text-muted-foreground">รับได้เมื่อถึง Lv.{r.minLevel}</p>
                  </div>
                  {r.claim ? (
                    <span className="shrink-0 rounded-full bg-primary/12 px-3 py-1 text-[13px] font-medium text-primary">{CLAIM_LABEL[r.claim]}</span>
                  ) : !r.available ? (
                    <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-[13px] text-muted-foreground">เร็ว ๆ นี้</span>
                  ) : (
                    <Button size="sm" variant={locked ? "outline" : "default"} disabled={!!user && locked} onClick={() => (r.kind === "sponsored" ? requireLogin("การรับรางวัล") && setClaiming(r) : void claim(r))}>
                      {locked && user ? <><Lock className="h-3.5 w-3.5" /> ยังไม่ถึงเลเวล</> : "รับรางวัล"}
                    </Button>
                  )}
                </article>
              );
            })}
            {rewards === null && <div className="h-24 animate-pulse rounded-2xl bg-secondary/60" />}
          </div>
          <p className="mt-4 rounded-2xl border border-dashed border-border p-4 text-[14px] leading-relaxed text-muted-foreground">
            ตอนนี้รางวัลเป็นของตกแต่งและสิทธิ์ภายในเว็บ รับได้ฟรี ถ้ามีผู้สนับสนุน เราอยากเพิ่มรางวัล เช่น สมาชิก AI แบบเสียเงิน ให้ครีเอเตอร์อันดับต้นของเดือน
          </p>
        </section>
      </div>

      <Modal open={!!claiming} onClose={() => setClaiming(null)} title={`รับ "${claiming?.title ?? ""}"`} description="บอกช่องทางติดต่อเพื่อให้เราส่งรางวัล เช่น LINE ID หรืออีเมล ข้อมูลนี้จะถูกลบทันทีหลังส่งมอบ">
        <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="LINE ID หรืออีเมล" className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 outline-none focus:border-primary" />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setClaiming(null)}>ยกเลิก</Button>
          <Button disabled={busy || contact.trim().length < 4} onClick={() => claiming && void claim(claiming, contact)}>ส่งคำขอ</Button>
        </div>
      </Modal>
    </div>
  );
}
