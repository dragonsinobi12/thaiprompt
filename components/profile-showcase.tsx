"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, BadgeCheck, ChevronDown, Copy, Grid3X3, Lock, Settings, Share2, Star } from "lucide-react";
import { CATEGORIES, TAGS_AI } from "@/lib/data";
import type { Profile } from "@/lib/server/community";
import { professionById } from "@/lib/professions";
import { usePosts } from "@/lib/client/use-posts";
import { apiFetch } from "@/lib/client/api";
import { useApp, usePatched } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DemoBadge } from "@/components/demo-badge";
import { Avatar } from "@/components/avatar";
import { PostCover } from "@/components/post-cover";
import { StatusBadge } from "@/components/status-badge";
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
    <Link href={`/post/${p.id}`} className="group block">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-secondary ring-1 ring-border/60">
        <PostCover post={p} className="transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-70 transition-opacity group-hover:opacity-100" />
        {p.status !== "published" ? (
          <StatusBadge status={p.status} className="absolute left-3 top-3 shadow" />
        ) : (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-bold text-white"><meta.Icon className="h-3 w-3" /> {meta.label}</span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-3 text-[12px] font-semibold text-white">
          <span className="inline-flex items-center gap-1"><Copy className="h-3.5 w-3.5" /> {nf(p.copies)}</span>
          {p.votes > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current text-yellow-300" /> {p.rating.toFixed(1)}</span>}
          <span className="ml-auto rounded-full bg-white/20 px-2 py-0.5">{p.ai}</span>
        </div>
      </div>
      <p className="mt-2 line-clamp-1 px-1 text-[14.5px] font-semibold group-hover:text-primary">{p.title}</p>
    </Link>
  );
}

export function ProfileShowcase({ profile: initial }: { profile: Profile }) {
  const { user, requireLogin, toast } = useApp();
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [tab, setTab] = useState<"works" | "saved">("works");
  const [type, setType] = useState("all");
  const [cat, setCat] = useState("");
  const [ai, setAi] = useState("");
  const [sort, setSort] = useState("new");
  const isMe = profile.isMe;
  const prof = professionById(profile.profession);

  const { items, loading, hasMore, loadMore } = usePosts(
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
      <header className="mb-8 flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-center sm:gap-6 sm:text-left">
        <div className="relative mb-3 grid sm:mb-0">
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
        <div className="min-w-0">
          <h1 className="flex items-center justify-center gap-1.5 font-display text-[28px] font-bold leading-tight sm:justify-start">
            {profile.name}
            {profile.official && <BadgeCheck className="h-6 w-6 text-primary" aria-label="บัญชีทางการ" />}
          </h1>
          {profile.demo && (
            <p className="mx-auto my-1.5 flex w-fit items-center gap-1.5 rounded-xl border border-dashed border-gold/60 bg-gold/10 px-3 py-1 text-[12.5px] font-medium text-gold sm:mx-0">
              <DemoBadge className="border-0 bg-transparent px-0" /> บัญชีจำลองสำหรับทดสอบระบบ — ไม่ใช่ผู้ใช้จริง ผลงานและตัวเลขในหน้านี้เป็นข้อมูลทดสอบ
            </p>
          )}
          <p className="text-[14px] text-muted-foreground">
            @{profile.handle}
            {prof && <> · {prof.label}</>}
            {!profile.official && <> · {profile.level.name}</>}
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 sm:justify-start">
            {isMe ? (
              <Link href="/settings" className={buttonVariants({ variant: "outline", className: "h-10 min-w-[150px]" })}><Settings className="h-4 w-4" /> แก้ไขโปรไฟล์</Link>
            ) : (
              <button
                type="button"
                onClick={follow}
                aria-pressed={profile.isFollowing}
                className={cn(
                  "inline-flex h-10 min-w-[150px] items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors",
                  profile.isFollowing ? "border border-border hover:border-destructive/60 hover:text-destructive" : "bg-foreground text-background hover:bg-foreground/85",
                )}
              >
                {profile.isFollowing ? "กำลังติดตาม" : "ติดตาม"}
              </button>
            )}
            <Button variant="ghost" size="icon" onClick={share} aria-label="แชร์โปรไฟล์"><Share2 className="h-[18px] w-[18px]" /></Button>
          </div>
          <p className="mt-3 text-[13.5px] text-muted-foreground">
            <b className="text-foreground">{nf(profile.stats.followers)}</b> ผู้ติดตาม <span className="mx-1.5">|</span>
            <b className="text-foreground">{nf(profile.stats.copies)}</b> ครั้งที่ถูกคัดลอก <span className="mx-1.5">|</span>
            <b className="text-foreground">{profile.stats.published}</b> ผลงาน
            {profile.stats.ratingCount > 0 && (<><span className="mx-1.5">|</span><b className="text-foreground">{profile.stats.avgRating.toFixed(1)}</b> ★ เฉลี่ย</>)}
          </p>
          {profile.bio && <p className="mt-2 max-w-md text-[14px]">{profile.bio}</p>}
        </div>
      </header>

      {!profile.official && (earned.length > 0 || profile.rewards.length > 0) && (
        <div className="mb-6 flex flex-wrap justify-center gap-2">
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
        <Select label="ประเภท" value={type} onChange={setType} options={[["all", "ทุกประเภท"], ["prompt", "Prompt"], ["extension", "Extension"], ["ai", "AI Insight"]]} />
        <Select label="หมวดหมู่" value={cat} onChange={setCat} options={[["", "ทุกหมวดหมู่"], ...CATEGORIES.map((c) => [c, c] as [string, string])]} />
        <Select label="AI" value={ai} onChange={setAi} options={[["", "ทุก AI"], ...TAGS_AI.map((c) => [c, c] as [string, string])]} />
        <div className="shrink-0 sm:ml-auto">
          <Select label="เรียงลำดับ" value={sort} onChange={setSort} options={[["new", "ล่าสุด"], ["popular", "ยอดนิยม"], ["rating", "คะแนนสูง"], ["trending", "มาแรง"]]} />
        </div>
      </div>

      {items.length ? (
        <>
          <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((p) => <WorkTile key={p.id} post={p} />)}
          </div>
          {hasMore && (
            <div className="mt-6 text-center"><Button variant="outline" onClick={() => void loadMore()} disabled={loading}>โหลดเพิ่ม</Button></div>
          )}
        </>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="aspect-[16/10] animate-pulse rounded-2xl bg-secondary" />)}
        </div>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-2 block text-foreground/80">{tab === "saved" ? "ยังไม่มีโพสต์ที่บันทึก" : isMe ? "ยังไม่มีผลงาน" : "ยังไม่มีผลงานที่ตรงเงื่อนไข"}</b>
          {isMe && tab === "works" && <Button size="sm" onClick={() => router.push("/create")}>+ สร้างโพสต์แรก (รับ 20 XP)</Button>}
        </div>
      )}
      {isMe && user && <p className="mt-8 text-center text-xs text-muted-foreground">โพสต์ที่รอตรวจหรือไม่ผ่านการตรวจจะเห็นเฉพาะคุณ</p>}
    </div>
  );
}
