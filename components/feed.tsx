"use client";

import { useEffect, useRef } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { SKILL_LABEL, type PostView } from "@/lib/data";
import { useApp } from "@/lib/store";
import { usePosts } from "@/lib/client/use-posts";
import { professionById } from "@/lib/professions";
import { POST_GRID, PostCard, PostCardSkeleton } from "@/components/post-card";
import { FilterChip, FilterPanel, SORTS, TYPES } from "@/components/filter-panel";
import { ProfessionIcon } from "@/components/profession-icon";
import { SectionIcon } from "@/components/section-title";
import { Button } from "@/components/ui/button";

const PAGE = 12;

/** initial = การ์ดชุดแรกจากเซิร์ฟเวอร์ (มากับ HTML) — null เมื่อเซิร์ฟเวอร์ดึงข้อมูลไม่ได้ แล้วหน้าเว็บจะโหลดเอง */
export function Feed({ initial }: { initial?: { items: PostView[]; nextCursor: number | null } | null }) {
  const { user, tab, setTab, cat, setCat, profession, setProfession, sort, setSort, query, tags, removeTag, setQuery, clearSearch, homeNonce } = useApp();
  // ใช้ข้อมูลจากเซิร์ฟเวอร์เฉพาะเมื่อยังไม่ได้ตั้งตัวกรอง (กลับมาหน้าแรกพร้อมตัวกรองเดิมต้องไม่เห็นรายการผิดชุด)
  const pristine = tab === "all" && !cat && !profession && sort === "popular" && !query && !tags.length;
  const { items, loading, error, approx, hasMore, loadMore, reload } = usePosts(
    { tab, cat, profession, q: query, tags, sort, limit: PAGE },
    { initial: pristine && initial?.items.length ? initial.items : undefined, initialCursor: initial?.nextCursor, viewerId: user?.id },
  );
  // กดโลโก้/หน้าแรกซ้ำ → โหลดโพสต์ล่าสุดใหม่
  const lastNonce = useRef(homeNonce);
  useEffect(() => {
    if (lastNonce.current === homeNonce) return;
    lastNonce.current = homeNonce;
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeNonce]);

  const prof = professionById(profession);
  const typeLabel = TYPES.find(([k]) => k === tab)![1];
  const sortLabel = SORTS.find(([k]) => k === sort)![1];
  const searching = !!query || tags.length > 0;
  // ส่วนท้ายของหัวข้อเป็นสีไล่เฉดชุดเดียวกับหัวข้อใหญ่ ให้เห็นทันทีว่ากำลังดูอะไรอยู่
  const [lead, accent] = searching ? ["", "ผลการค้นหา"] : prof ? ["Prompt สำหรับ", prof.label] : tab === "all" ? [`Prompt และ${SKILL_LABEL} `, "แนะนำ"] : ["", typeLabel];
  const clearAll = () => {
    clearSearch();
    setProfession(null);
    setTab("all");
    setSort("popular");
  };

  return (
    <div>
      <div className="relative mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex min-w-0 items-center gap-3 max-sm:w-full">
          {!searching && prof ? <ProfessionIcon p={prof} size={40} /> : <SectionIcon Icon={searching ? Search : Sparkles} />}
          <h2 className="min-w-0 font-display text-[clamp(20px,3vw,27px)] font-bold leading-[1.35] tracking-tight">{lead}<span className="hero-title">{accent}</span></h2>
        </div>
        <p className="min-w-0 flex-1 text-[14px] text-muted-foreground" aria-live="polite">
          {loading && !items.length ? "กำลังโหลด…" : approx ? "ยังไม่มีโพสต์ที่ตรงทุกคำ นี่คือโพสต์ที่ใกล้เคียง" : searching ? items.length ? `พบ ${items.length}${hasMore ? "+" : ""} รายการ` : "" : `เรียงตาม${sortLabel}`}
        </p>
        <FilterPanel />
      </div>

      {(prof || cat || tab !== "all" || searching) && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {query && <FilterChip label={`“${query}”`} onRemove={() => setQuery("")} />}
          {tags.map((t) => <FilterChip key={t} label={t} onRemove={() => removeTag(t)} />)}
          {prof && <FilterChip label={prof.label} onRemove={() => setProfession(null)} icon={<ProfessionIcon p={prof} size={20} />} />}
          {cat && <FilterChip label={cat} onRemove={() => setCat(null)} />}
          {tab !== "all" && <FilterChip label={typeLabel} onRemove={() => setTab("all")} />}
          <button type="button" onClick={clearAll} className="min-h-8 px-1 text-[14px] font-medium text-primary hover:underline">ล้างทั้งหมด</button>
        </div>
      )}

      {error && !items.length ? (
        <div role="alert" className="rounded-2xl border border-dashed border-border py-12 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground">ยังโหลดรายการ Prompt ไม่ได้</b>
          {error}
          <div className="mt-4"><Button size="sm" variant="outline" onClick={() => void reload()}>ลองใหม่</Button></div>
        </div>
      ) : items.length ? (
        <>
          <div className={POST_GRID}>
            {/* รูปของใบแรกเห็นทันทีที่เปิดหน้า จึงให้โหลดก่อน ใบอื่นโหลดเมื่อเลื่อนถึง */}
            {items.map((p, i) => <PostCard key={p.id} post={p} priority={i === 0} />)}
          </div>
          {hasMore && (
            <div className="mt-6 text-center">
              <Button variant="outline" onClick={() => void loadMore()} disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />} ดูเพิ่ม
              </Button>
            </div>
          )}
        </>
      ) : loading ? (
        <div role="status" aria-label="กำลังโหลดรายการ Prompt" className={POST_GRID}>
          {Array.from({ length: 8 }).map((_, i) => <PostCardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border py-12 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground">
            {prof && cat ? `ยังไม่มี Prompt สำหรับ${prof.label} ในงานประเภท ${cat}` : searching ? "ยังไม่เจอโพสต์ที่ตรงกับคำค้นนี้" : "ยังไม่มีโพสต์ที่ตรงกับตัวกรองนี้"}
          </b>
          {prof && cat ? "ลองเอาตัวกรองออกหนึ่งอย่าง" : searching ? "ลองใช้คำที่สั้นลง เช่น สรุป อีเมล หรือชื่ออาชีพของคุณ" : "ลองล้างตัวกรองแล้วเลือกใหม่"}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {prof && cat && <Button size="sm" variant="outline" onClick={() => setCat(null)}>ดูทุกประเภทงาน</Button>}
            {prof && cat && <Button size="sm" variant="outline" onClick={() => setProfession(null)}>ดูทุกอาชีพ</Button>}
            <Button size="sm" variant="outline" onClick={clearAll}>ล้างทั้งหมด</Button>
          </div>
        </div>
      )}
    </div>
  );
}
