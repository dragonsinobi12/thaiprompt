"use client";

import Link from "next/link";
import { useApp } from "@/lib/store";
import { usePosts } from "@/lib/client/use-posts";
import { PostCard, PostCardSkeleton } from "@/components/post-card";
import { BackLink } from "@/components/post-detail";
import { buttonVariants } from "@/components/ui/button";

export function SavedList() {
  const { user, authLoading } = useApp();
  const { items, loading } = usePosts({ saved: true, tab: "all", sort: "new", limit: 30 }, { enabled: !!user });
  return (
    <>
      <BackLink />
      <h1 className="mb-1.5 font-display text-[clamp(26px,4vw,38px)] font-bold tracking-tight">บันทึกไว้</h1>
      <p className="mb-5 text-[15px] text-muted-foreground">โพสต์ที่คุณกดบันทึกเก็บไว้อ่านหรือใช้ภายหลัง (เห็นเฉพาะคุณ)</p>
      {!user && !authLoading ? (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-3 block text-base text-foreground/80">เข้าสู่ระบบเพื่อดูโพสต์ที่บันทึกไว้</b>
          <Link href="/login?callbackUrl=%2Fsaved" className={buttonVariants()}>เข้าสู่ระบบ</Link>
        </div>
      ) : items.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{items.map((p) => <PostCard key={p.id} post={p} />)}</div>
      ) : loading || authLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{[0, 1].map((i) => <PostCardSkeleton key={i} />)}</div>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground/80">ยังไม่มีโพสต์ที่บันทึก</b>
          กดปุ่ม &quot;บันทึก&quot; บนการ์ดที่สนใจเพื่อเก็บไว้อ่านทีหลัง
        </div>
      )}
    </>
  );
}
