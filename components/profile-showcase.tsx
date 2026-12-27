"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, BadgeCheck, ChevronDown, Copy, Grid3X3, Lock, Settings, Share2, Star, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { SKILL_LABEL, CATEGORIES, TAGS_AI } from "@/lib/data";
import type { Profile } from "@/lib/server/community";
import { professionById } from "@/lib/professions";
import { usePosts } from "@/lib/client/use-posts";
import { apiFetch } from "@/lib/client/api";
import { setOpening } from "@/lib/client/opening-post";
import { useApp, usePatched } from "@/lib/store";
import { cn } from "@/lib/utils";
import { LoadError } from "@/components/load-error";
import { DEMO_HINT, DemoBadge } from "@/components/demo-badge";
import { Avatar } from "@/components/avatar";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { StatusBadge } from "@/components/status-badge";
import { TitleText } from "@/components/title-text";
import { TYPE_META } from "@/components/type-meta";
import { Button, buttonVariants } from "@/components/ui/button";
import type { PostView } from "@/lib/data";

const nf = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="glass relative inline-flex h-9 shrink-0 items-center rounded-full pl-3.5 pr-8 text-[13px] font-semibold sm:h-10 sm:pl-4 sm:pr-9 sm:text-[13.5px]">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="appearance-none bg-transparent outline-none">
        {options.map(([v, l]) => (
          <option key={v} value={v} className="bg-popover text-foreground">{l}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted-foreground sm:right-3" />
    </label>
  );
}

function WorkTile({ post }: { post: PostView }) {
  const p = usePatched(post);
  const meta = TYPE_META[p.type];
  return (
    <Link href={`/post/${p.id}`} onClick={() => setOpening(p)} className="group block">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-secondary ring-1 ring-border/60">
        <PostMorph id={p.id} from="post">
          <span className="absolute inset-0 block overflow-hidden"><PostCover post={p} className="transition-transform duration-300 ease-out group-hover:scale-[1.03]" /></span>
        </PostMorph>
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-70 transition-opacity group-hover:opacity-100" />
        {p.status !== "published" ? (
          <StatusBadge status={p.status} className="absolute left-3 top-3 shadow" />
        ) : (
          p.type !== "prompt" && <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-0.5 text-[12px] font-semibold text-white"><meta.Icon className="h-3 w-3" /> {meta.label}</span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-3 text-[13px] font-semibold text-white">
          <span className="inline-flex items-center gap-1"><Copy className="h-3.5 w-3.5" /> {nf(p.copies)}</span>
          {p.votes > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current text-yellow-300" /> {p.rating.toFixed(1)}</span>}
          <span className="ml-auto rounded-full bg-white/20 px-2 py-0.5">{p.ai}</span>
        </div>
      </div>
      <p className="mt-2.5 line-clamp-2 px-1 text-[15.5px] font-semibold leading-snug group-hover:text-primary"><TitleText>{p.title}</TitleText></p>
    </Link>
  );
}

export function ProfileShowcase({ profile: initial }: { profile: Profile }) {
  const { user, requireLogin, toast, patches } = useApp();
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [tab, setTab] = useState<"works" | "saved">("works");
  const [type, setType] = useState("all");
  const [cat, setCat] = useState("");
  const [ai, setAi] = useState("");
  const [sort, setSort] = useState("new");
  const isMe = profile.isMe;
  const prof = professionById(profile.profession);

  const { items, loading, error, stale, hasMore, loadMore, reload } = usePosts(
    tab === "saved" ? { saved: true, tab: type, cat, tags: ai ? [ai] : [], sort } : { author: profile.handle, tab: type, cat, tags: ai ? [ai] : [], sort, limit: 12 },
  );

  const follow = async () => {
    if (!requireLogin("การติดตามครีเอเตอร์")) return;
    try {
      const r = await apiFetch<{ following: boolean }>(`/api/users/${profile.handle}/follow`, { method: "POST" });
      setProfile((p) => ({ ...p, isFollowing: r.following, stats: { ...p.stats, followers: p.stats.followers + (r.following ? 1 : -1) } }));
    } catch {}
  };
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: profile.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("คัดลอกลิงก์โปรไฟล์แล้ว");
      }
    } catch {}
  };

  const earned = profile.badges.filter((b) => b.earned);

  return (
    <div>
      {/* ---------- ส่วนหัวโปรไฟล์ ---------- */}
      {/*
        ส่วนหัวโปรไฟล์ — ออกแบบให้อยู่กึ่งกลางบนมือถือเสมอ ไม่ว่าเนื้อหาจะยาว/สั้น/มีหรือไม่มี:
        ชื่อยาวตัดบรรทัดได้, ปุ่มติดตามอยู่กลางพอดี (ปุ่มแชร์มีช่องว่างคู่ฝั่งซ้าย), สถิติเป็นตาราง 2×2 ขนาดเท่ากัน
      */}
      <header className="mb-8 flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:justify-center sm:gap-7 sm:text-left">
        <div className="relative grid shrink-0">
          {profile.frame ? (
            <Avatar name={profile.name} src={profile.image} frame={profile.frame} className="h-28 w-28 text-3xl [--frame-width:4px]" />
          ) : (
            // ใช้ grid (ไม่ใช่ block) กันช่องว่างใต้บรรทัด ที่ทำให้วงเลเวลเป็นวงรีและรูปเยื้องบน iPhone
            <div className="grid rounded-full p-[3px]" title={`ความคืบหน้าสู่เลเวลถัดไป ${Math.round(profile.level.progress * 100)}%`} style={{ background: `conic-gradient(hsl(var(--primary)) ${profile.level.progress * 360}deg, hsl(var(--border)) 0)` }}>
              <div className="grid rounded-full bg-background p-1">
                <Avatar name={profile.name} src={profile.image} className="h-24 w-24 text-3xl" />
              </div>
            </div>
          )}
          {!profile.official && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground shadow">Lv.{profile.level.level}</span>
          )}
        </div>
        <div className="flex w-full min-w-0 max-w-xl flex-col items-center sm:items-start">
          <h1 className="flex max-w-full flex-wrap items-center justify-center gap-x-1.5 font-display text-[26px] font-bold leading-tight [overflow-wrap:anywhere] sm:justify-start sm:text-[28px]">
            {profile.name}
            {profile.official && <BadgeCheck className="h-6 w-6 shrink-0 text-primary" aria-label="บัญชีทางการ" />}
          </h1>
          {profile.demo && (
            <p className="mt-2 flex max-w-md items-start gap-1.5 rounded-xl border border-dashed border-gold/60 bg-gold/10 px-3 py-1.5 text-left text-[13.5px] leading-snug text-gold">
              <DemoBadge className="mt-px border-0 bg-transparent px-0" />
              <span>{DEMO_HINT} ผลงานและตัวเลขในหน้านี้เป็นข้อมูลทดสอบ</span>
            </p>
          )}
          <p className="mt-1.5 flex max-w-full flex-wrap justify-center gap-x-3 text-[14.5px] text-muted-foreground [overflow-wrap:anywhere] sm:justify-start">
            <span>@{profile.handle}</span>
            {prof && <span>{prof.label}</span>}
            {!profile.official && <span>{profile.level.name}</span>}
          </p>
          <div className="mt-3 grid w-full max-w-[18rem] grid-cols-[2.5rem_1fr_2.5rem] items-center gap-2 sm:flex sm:w-auto sm:max-w-none">
            <span aria-hidden className="sm:hidden" />
            {isMe ? (
              <Link href="/settings" className={buttonVariants({ variant: "outline", className: "h-10 w-full sm:w-auto sm:min-w-[150px]" })}><Settings className="h-4 w-4" /> แก้ไขโปรไฟล์</Link>
            ) : (
              <button
                type="button"
                onClick={follow}
                aria-pressed={profile.isFollowing}
                className={cn(
                  "inline-flex h-10 w-full items-center sm:w-auto sm:min-w-[150px] justify-center rounded-full px-5 text-sm font-semibold transition-colors",
                  profile.isFollowing ? "border border-border hover:border-destructive/60 hover:text-destructive" : "bg-foreground text-background hover:bg-foreground/85",
                )}
              >
                {profile.isFollowing ? "กำลังติดตาม" : "ติดตาม"}
              </button>
            )}
            <Button variant="ghost" size="icon" onClick={share} aria-label="แชร์โปรไฟล์" className="justify-self-center"><Share2 className="h-[18px] w-[18px]" /></Button>
          </div>
          <dl className="mt-4 grid w-full max-w-sm grid-cols-2 gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:gap-x-6 sm:gap-y-1">
            {([
              [nf(profile.stats.followers), "ผู้ติดตาม"],
              [nf(profile.stats.copies), "ครั้งที่ถูกคัดลอก"],
              [nf(profile.stats.published), "ผลงาน"],
              [profile.stats.ratingCount > 0 ? `${profile.stats.avgRating.toFixed(1)} ★` : "–", "คะแนนเฉลี่ย"],
            ] as const).map(([v, l]) => (
              <div key={l} className="flex flex-col-reverse items-center rounded-xl border border-border/70 bg-background/50 px-2 py-2 sm:flex-row-reverse sm:items-baseline sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0">
                <dt className="text-[13px] text-muted-foreground">{l}</dt>
                <dd className="font-display text-[17px] font-bold leading-tight sm:text-[15px]">{v}</dd>
              </div>
            ))}
          </dl>
          {profile.bio && <p className="mt-3 max-w-md whitespace-pre-line text-[15px] [overflow-wrap:anywhere]">{profile.bio}</p>}
        </div>
      </header>

      {!profile.official && (earned.length > 0 || profile.rewards.length > 0) && (
        <div className="mx-auto mb-6 flex max-w-2xl flex-wrap justify-center gap-2">
          {earned.map((b) => (
            <span key={b.id} title={b.desc} className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[12.5px] font-semibold text-gold"><Award className="h-3.5 w-3.5" /> {b.label}</span>
          ))}
          {profile.rewards.map((r) => (
            <span key={r.id} className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[12.5px] font-semibold text-primary">{r.title}</span>
          ))}
        </div>
      )}

      {/* ---------- แท็บ + ตัวกรอง ---------- */}
      <div className="mb-4 flex items-center gap-1 border-b border-border">
        {([["works", Grid3X3, "ผลงาน"], ...(isMe ? [["saved", Lock, "บันทึกไว้ (เห็นเฉพาะคุณ)"] as const] : [])] as const).map(([k, Icon, l]) => (
          <button key={k} onClick={() => setTab(k)} aria-selected={tab === k} role="tab" className={cn("relative inline-flex items-center gap-1.5 px-4 py-2.5 text-[14px] font-semibold", tab === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
            <Icon className="h-4 w-4" /> {l}
            {tab === k && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />}
          </button>
        ))}
      </div>
      {/* มือถือ: ตัวกรองทั้งหมดอยู่แถวเดียว เลื่อนซ้าย-ขวาได้ | คอม: เรียงลำดับชิดขวา */}
      <div className="no-scrollbar -mx-4 mb-5 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <Select label="ประเภท" value={type} onChange={setType} options={[["all", "ทุกประเภท"], ["prompt", "Prompt"], ["extension", SKILL_LABEL], ["ai", "เคล็ดลับ AI"]]} />
        <Select label="หมวดหมู่" value={cat} onChange={setCat} options={[["", "ทุกหมวดหมู่"], ...CATEGORIES.map((c) => [c, c] as [string, string])]} />
        <Select label="AI" value={ai} onChange={setAi} options={[["", "ทุก AI"], ...TAGS_AI.map((c) => [c, c] as [string, string])]} />
        <div className="shrink-0 sm:ml-auto">
          <Select label="เรียงลำดับ" value={sort} onChange={setSort} options={[["new", "ล่าสุด"], ["popular", "ยอดนิยม"], ["rating", "คะแนนสูง"], ["trending", "มาแรง"]]} />
        </div>
      </div>

      {error && (stale || !items.length) ? (
        <LoadError message={error} onRetry={() => void reload()} />
      ) : items.length ? (
        <>
          <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => <WorkTile key={p.id} post={p} />)}
          </div>
          {hasMore && (
            <div className="mt-6 text-center"><Button variant="outline" onClick={() => void loadMore(tab === "saved" ? items.filter((p) => patches[p.id]?.bookmarked === false).length : 0)} disabled={loading}>ดูเพิ่ม</Button></div>
          )}
        </>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="aspect-[16/10] animate-pulse rounded-2xl bg-secondary" />)}
        </div>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-3 block text-foreground">{tab === "saved" ? "ยังไม่มีโพสต์ที่บันทึก" : isMe && !type.replace("all", "") && !cat && !ai ? "ยังไม่มีผลงาน มาแบ่งปัน Prompt แรกของคุณกัน" : "ยังไม่มีผลงานที่ตรงกับตัวกรองนี้"}</b>
          {isMe && tab === "works" && <Button size="sm" onClick={() => router.push("/create")}>สร้างโพสต์</Button>}
        </div>
      )}
      {isMe && user && (
        <div className="mt-8 text-center lg:hidden">
          <Button variant="outline" onClick={() => void signOut({ callbackUrl: "/" })}><LogOut className="h-4 w-4" /> ออกจากระบบ</Button>
        </div>
      )}
      {isMe && user && <p className="mt-8 text-center text-[13.5px] text-muted-foreground">โพสต์ที่รอตรวจหรือยังไม่ผ่านการตรวจ มีแค่คุณที่เห็น</p>}
    </div>
  );
}
