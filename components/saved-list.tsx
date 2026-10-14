"use client";

import { useApp } from "@/lib/store";
import { PostCard } from "@/components/post-card";
import { BackLink } from "@/components/post-detail";

export function SavedList() {
  const { posts } = useApp();
  const list = posts.filter((p) => p.bookmarked);
  return (
    <>
      <BackLink />
      <h1 className="mb-1.5 font-display text-[clamp(26px,4vw,38px)] font-bold tracking-tight">บันทึกไว้</h1>
      <p className="mb-5 text-[15px] text-muted-foreground">โพสต์ที่คุณกดบันทึกเก็บไว้อ่านหรือใช้ภายหลัง</p>
      {list.length ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {list.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground/80">ยังไม่มีโพสต์ที่บันทึก</b>
          กดปุ่มบันทึกทางขวาของการ์ดที่สนใจเพื่อเก็บไว้อ่านทีหลัง
        </div>
      )}
    </>
  );
}
