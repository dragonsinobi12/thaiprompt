"use client";

import Link from "next/link";
import { useApp } from "@/lib/store";
import { usePosts } from "@/lib/client/use-posts";
import { POST_GRID, PostCard, PostCardSkeleton } from "@/components/post-card";
import { LoadError } from "@/components/load-error";
import { Button, buttonVariants } from "@/components/ui/button";

export function SavedList() {
  const { user, authLoading, patches } = useApp();
  const { items, loading, error, hasMore, loadMore, reload } = usePosts({ saved: true, tab: "all", sort: "new", limit: 30 }, { enabled: !!user });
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
        <>
          <div className={POST_GRID}>{items.map((p) => <PostCard key={p.id} post={p} />)}</div>
          {hasMore && (
            <div className="mt-6 text-center">
              {error && <p role="alert" className="mb-3 text-[14.5px] text-muted-foreground">{error}</p>}
              <Button variant="outline" onClick={() => void loadMore(items.filter((p) => patches[p.id]?.bookmarked === false).length)} disabled={loading}>ดูเพิ่ม</Button>
            </div>
          )}
        </>
      ) : error ? (
        <LoadError message={error} onRetry={() => void reload()} />
      ) : loading || authLoading ? (
        <div className={POST_GRID}>{[0, 1, 2, 3].map((i) => <PostCardSkeleton key={i} />)}</div>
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
