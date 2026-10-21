"use client";

import { useEffect, useRef } from "react";
import { Loader2, X } from "lucide-react";
import { useApp, type Sort, type Tab } from "@/lib/store";
import { usePosts } from "@/lib/client/use-posts";
import { professionById } from "@/lib/professions";
import { PostCard, PostCardSkeleton } from "@/components/post-card";
import { CategoryTiles } from "@/components/category-tiles";
import { ModeTabs } from "@/components/mode-tabs";
import { ProfessionIcon } from "@/components/profession-icon";
import { Button } from "@/components/ui/button";

const HEADS: Record<Tab, { h: string; s: string }> = {
  all: { h: "แนะนำวันนี้", s: "เนื้อหาที่ชุมชนใช้บ่อยและให้คะแนนสูง — ส่วนเสริมอยู่ในแท็บ Extension แยกต่างหาก" },
  prompt: { h: "Prompt", s: "ข้อความคำสั่งที่คัดลอกไปใช้กับ AI ได้ทันที" },
  extension: { h: "Extension", s: "ส่วนเสริมและเครื่องมือประกอบการใช้ AI พร้อมวิธีติดตั้งแบบย่อ" },
  ai: { h: "AI Insight", s: "เทคนิคที่ระบบรวบรวมและปรับปรุงให้เป็นปัจจุบัน ผ่านการตรวจโดยผู้ดูแลก่อนเผยแพร่" },
};

const SORTS: [Sort, string][] = [
  ["popular", "ยอดนิยม"],
  ["trending", "มาแรง"],
  ["rating", "คะแนนสูง"],
  ["new", "ล่าสุด"],
];

export function Feed() {
  const { tab, cat, profession, setProfession, sort, setSort, query, tags, clearSearch, openPicker, homeNonce } = useApp();
  const { items, loading, error, hasMore, loadMore, reload } = usePosts({ tab, cat, profession, q: query, tags, sort });
  // กดโลโก้/หน้าแรกซ้ำ → โหลดโพสต์ล่าสุดใหม่
  const lastNonce = useRef(homeNonce);
  useEffect(() => {
    if (lastNonce.current === homeNonce) return;
    lastNonce.current = homeNonce;
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeNonce]);
  const head = HEADS[tab];
  const prof = professionById(profession);

  return (
    <div id="feed" className="scroll-mt-24">
      <ModeTabs />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="mb-1.5 font-display text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight">{head.h}</h1>
          <p className="text-[15px] text-muted-foreground">{head.s}</p>
        </div>
        {prof ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-1 pl-1 pr-2 text-sm font-semibold">
            <ProfessionIcon p={prof} size={26} />
            {prof.label}
            <button onClick={() => setProfession(null)} aria-label="ล้างตัวกรองอาชีพ" className="rounded-full p-0.5 hover:bg-primary/20">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ) : (
          <Button size="sm" variant="outline" onClick={openPicker}>เลือกตามอาชีพ</Button>
        )}
      </div>

      <CategoryTiles />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        {(query || tags.length > 0) && (
          <p className="text-[13.5px] text-muted-foreground">
            {loading ? "กำลังค้นหา…" : `พบ ${items.length}${hasMore ? "+" : ""} รายการ`}
            {query && ` สำหรับ “${query}”`}
            {tags.length > 0 && ` ในแท็ก ${tags.join(", ")}`} ·{" "}
            <button className="text-primary hover:underline" onClick={clearSearch}>ล้างเงื่อนไข</button>
          </p>
        )}
        <div role="radiogroup" aria-label="เรียงลำดับ" className="glass flex rounded-full p-1 sm:ml-auto">
          {SORTS.map(([k, l]) => (
            <button
              key={k}
              role="radio"
              aria-checked={sort === k}
              onClick={() => setSort(k)}
              className={sort === k ? "rounded-full bg-primary px-3 py-1 text-[12.5px] font-semibold text-primary-foreground" : "rounded-full px-3 py-1 text-[12.5px] text-muted-foreground hover:text-foreground"}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground/80">โหลดข้อมูลไม่สำเร็จ</b>
          {error}
          <div className="mt-4"><Button size="sm" variant="outline" onClick={() => void reload()}>ลองใหม่</Button></div>
        </div>
      ) : items.length ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {items.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
          {hasMore && (
            <div className="mt-6 text-center">
              <Button variant="outline" onClick={() => void loadMore()} disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />} โหลดเพิ่ม
              </Button>
            </div>
          )}
        </>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <PostCardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground/80">ยังไม่มีเนื้อหาที่ตรงเงื่อนไข</b>
          ลองลบแท็กบางตัว เปลี่ยนอาชีพ หรือค้นด้วยคำที่กว้างขึ้น
          <div className="mt-4">
            <Button size="sm" variant="outline" onClick={() => { clearSearch(); setProfession(null); }}>ล้างเงื่อนไขทั้งหมด</Button>
          </div>
        </div>
      )}
    </div>
  );
}
