"use client";

import Link from "next/link";
import { useApp } from "@/lib/store";
import { usePosts } from "@/lib/client/use-posts";
import { PostCard, PostCardSkeleton } from "@/components/post-card";
import { buttonVariants } from "@/components/ui/button";

export function SavedList() {
  const { user, authLoading } = useApp();
  const { items, loading } = usePosts({ saved: true, tab: "all", sort: "new", limit: 30 }, { enabled: !!user });
  return (
    <>
      <h1 className="mb-1.5 font-display text-[clamp(26px,4vw,38px)] font-bold tracking-tight">บันทึกไว้</h1>
      <p className="mb-6 text-[15.5px] text-muted-foreground">โพสต์ที่คุณเก็บไว้ใช้ทีหลัง เห็นเฉพาะคุณ</p>
      {!user && !authLoading ? (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-3 block text-base text-foreground/80">เข้าสู่ระบบเพื่อดูโพสต์ที่บันทึกไว้</b>
          <Link href="/login?callbackUrl=%2Fsaved" className={buttonVariants()}>เข้าสู่ระบบ</Link>
        </div>
      ) : items.length ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <PostCard key={p.id} post={p} />)}</div>
      ) : loading || authLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <PostCardSkeleton key={i} />)}</div>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <b className="mb-1 block text-base text-foreground">ยังไม่มีโพสต์ที่บันทึก</b>
          <p>เจอโพสต์ที่ชอบ กดรูปที่คั่นหนังสือบนการ์ดเพื่อเก็บไว้ที่นี่ได้เลย</p>
          <Link href="/#feed" className={buttonVariants({ variant: "outline", className: "mt-4" })}>ดูคลัง Prompt</Link>
        </div>
      )}
    </>
  );
}
