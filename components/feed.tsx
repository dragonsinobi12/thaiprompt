"use client";

import { useMemo } from "react";
import { useApp, type Tab } from "@/lib/store";
import { PostCard } from "@/components/post-card";
import { CategoryTiles } from "@/components/category-tiles";
import { ModeTabs } from "@/components/mode-tabs";
import { Button } from "@/components/ui/button";

const HEADS: Record<Tab, { h: string; s: string }> = {
  all: { h: "แนะนำวันนี้", s: "เนื้อหาที่ชุมชนให้คะแนนสูงและถูกนำไปใช้บ่อย — ส่วนเสริมอยู่ในแท็บ Extension แยกต่างหาก" },
  prompt: { h: "Prompt", s: "ข้อความคำสั่งที่คัดลอกไปใช้กับ AI ได้ทันที" },
  extension: { h: "Extension", s: "ส่วนเสริมและเครื่องมือประกอบการใช้ AI พร้อมวิธีติดตั้งแบบย่อ" },
  ai: { h: "AI Insight", s: "เทคนิคที่ระบบรวบรวมและปรับปรุงให้เป็นปัจจุบันทุกสัปดาห์ ผ่านการตรวจโดยผู้ดูแลก่อนเผยแพร่" },
};

export function Feed() {
  const { posts, tab, cat, sort, setSort, query, tags, clearSearch } = useApp();

  const list = useMemo(() => {
    let l = posts.slice();
    // Extension เป็นเนื้อหาคนละลักษณะ จึงไม่ปนในฟีดรวม
    if (tab === "all") l = l.filter((p) => p.type !== "extension");
    else l = l.filter((p) => p.type === tab);
    if (cat) l = l.filter((p) => p.cat === cat);
    if (tags.length) l = l.filter((p) => tags.every((t) => p.cat === t || p.ai === t));
    if (query) {
      const q = query.toLowerCase();
      l = l.filter((p) => `${p.title} ${p.body} ${p.cat} ${p.ai}`.toLowerCase().includes(q));
    }
    l.sort((a, b) => (sort === "popular" ? b.copies - a.copies : b.rating - a.rating));
    return l;
  }, [posts, tab, cat, tags, query, sort]);

  const head = HEADS[tab];

  return (
    <div id="feed" className="scroll-mt-24">
      <ModeTabs />
      <div className="mb-4">
        <h1 className="mb-1.5 font-display text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight">{head.h}</h1>
        <p className="text-[15px] text-muted-foreground">{head.s}</p>
      </div>

      <CategoryTiles />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        {(query || tags.length > 0) && (
          <p className="text-[13.5px] text-muted-foreground">
            พบ {list.length} รายการ{query && ` สำหรับ “${query}”`}
            {tags.length > 0 && ` ในแท็ก ${tags.join(", ")}`} ·{" "}
            <button className="text-primary hover:underline" onClick={clearSearch}>ล้างเงื่อนไข</button>
          </p>
        )}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as "popular" | "rating")}
          aria-label="เรียงลำดับ"
          className="glass ml-auto h-9 rounded-full bg-card px-3.5 text-[13px] text-muted-foreground outline-none focus:border-primary"
        >
          <option value="popular">เรียงตามความนิยม</option>
          <option value="rating">เรียงตามคะแนน</option>
        </select>
      </div>

      {list.length ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {list.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground/80">ยังไม่มีเนื้อหาที่ตรงเงื่อนไข</b>
          ลองลบแท็กบางตัว หรือค้นด้วยคำที่กว้างขึ้น
          <div className="mt-4"><Button size="sm" variant="outline" onClick={clearSearch}>ล้างเงื่อนไขทั้งหมด</Button></div>
        </div>
      )}
    </div>
  );
}
