"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, FlaskConical, Star } from "lucide-react";
import type { PostView } from "@/lib/data";
import { setOpening } from "@/lib/client/opening-post";
import { useApp, usePatched } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/copy-button";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { PostTags } from "@/components/post-tags";
import { DEMO_HINT } from "@/components/demo-badge";
import { TitleText } from "@/components/title-text";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { TYPE_META } from "@/components/type-meta";

type Face = Pick<PostView, "type" | "title" | "cat" | "ai" | "image" | "status"> & { id?: string; author?: { demo?: boolean } };

/**
 * หน้าการ์ด: รูป → ชื่อเรื่อง → แท็ก เท่านั้น (เนื้อหา วันที่ และผลทดสอบอยู่ในหน้าโพสต์)
 * ใช้ร่วมกันทั้งในฟีดและตัวอย่างบนหน้าสร้างโพสต์ จึงเห็นตรงกันเสมอ
 */
export function PostCardFace({ post: p, href, children, priority }: { post: Face; href?: string; children?: ReactNode; priority?: boolean }) {
  const meta = TYPE_META[p.type];
  const cover = (
    <div className="absolute inset-0 overflow-hidden">
      <PostCover post={p} priority={priority} className="transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
    </div>
  );
  return (
    <article className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors duration-200 focus-within:border-primary/60 hover:border-primary/50">
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-secondary">
        {href && p.id && p.image ? <PostMorph id={p.id} from="post">{cover}</PostMorph> : cover}
        <span className="absolute left-3 top-3 flex gap-1.5">
          {p.status !== "published" && <StatusBadge status={p.status} className="bg-black/70 text-white" />}
          {p.type !== "prompt" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[12px] font-semibold text-white">
              <meta.Icon className="h-3.5 w-3.5" /> {meta.label}
            </span>
          )}
          {p.author?.demo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[12px] font-semibold text-amber-200" title={DEMO_HINT}>
              <FlaskConical className="h-3.5 w-3.5" aria-hidden /> จำลอง
            </span>
          )}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <h3 className="line-clamp-2 text-[17px] font-semibold leading-[1.45] xl:text-[16px] 2xl:text-[17px]">
          {/* ลิงก์คลุมทั้งการ์ด: กดตรงไหนก็เปิดโพสต์ได้ ยกเว้นปุ่มด้านล่าง */}
          {href ? <Link href={href} onClick={() => p.id && setOpening({ ...p, id: p.id })} className="outline-none after:absolute after:inset-0 after:content-['']"><TitleText>{p.title}</TitleText></Link> : <TitleText>{p.title}</TitleText>}
        </h3>
        {/* ป้ายกับแถวล่างชิดขอบล่างของการ์ดเสมอ ชื่อสั้นหรือยาวต่างกัน ป้ายก็ยังอยู่แนวเดียวกันทั้งแถว */}
        <div className="mt-auto pt-2.5">
          <PostTags ai={p.ai} cat={p.cat} />
          {children}
        </div>
      </div>
    </article>
  );
}

/** ตารางการ์ดโพสต์ (หน้าแรกและหน้าที่บันทึกไว้): มือถือ 1 คอลัมน์ แท็บเล็ต 2 โน้ตบุ๊กเล็ก 3 จอคอมทั่วไป 4 (เท่ากับหน้ามาแรง) */
export const POST_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 xl:gap-4 2xl:gap-5";

export function PostCard({ post, priority }: { post: PostView; priority?: boolean }) {
  const p = usePatched(post);
  const { toggleBookmark } = useApp();
  const isExt = p.type === "extension";
  const mark = p.bookmarked ? "บันทึกแล้ว" : "บันทึก";

  return (
    <PostCardFace post={p} href={`/post/${p.id}`} priority={priority}>
      <div className="flex min-h-[50px] items-center justify-between gap-3 pt-3">
        <p className="min-w-0 text-[13px] leading-[1.45] text-muted-foreground">
          {p.type !== "ai" && (p.votes ? (
            <span className="flex items-center gap-1 text-foreground">
              <Star className="h-3.5 w-3.5 fill-current text-gold" aria-hidden /> <b className="font-semibold">{p.rating.toFixed(1)}</b> ({p.votes.toLocaleString()})
              <span className="sr-only">คะแนนเฉลี่ยจาก {p.votes} คน</span>
            </span>
          ) : (
            <span className="block">ยังไม่มีคะแนน</span>
          ))}
          {!isExt && p.copies > 0 && <span className="block">คัดลอก {p.copies.toLocaleString()} ครั้ง</span>}
        </p>
        <div className="relative z-10 flex shrink-0 items-center gap-1.5">
          {isExt ? (
            <Link href={`/post/${p.id}`} tabIndex={-1} aria-hidden className={buttonVariants({ variant: "soft", size: "sm", className: "h-9" })}>
              วิธีติดตั้ง
            </Link>
          ) : (
            <CopyButton post={p} variant="soft" size="sm" className="h-9" />
          )}
          <button
            type="button"
            aria-pressed={p.bookmarked}
            aria-label={mark}
            title={mark}
            disabled={p.status !== "published"}
            onClick={() => void toggleBookmark(p)}
            className={cn("grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-secondary disabled:opacity-40", p.bookmarked ? "text-primary" : "text-muted-foreground hover:text-foreground")}
          >
            {p.bookmarked ? <BookmarkCheck className="h-[18px] w-[18px]" /> : <Bookmark className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>
    </PostCardFace>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="aspect-[16/9] animate-pulse bg-secondary" />
      <div className="space-y-2.5 p-4">
        <div className="h-4 w-4/5 animate-pulse rounded bg-secondary" />
        <div className="h-3 w-2/5 animate-pulse rounded bg-secondary" />
        <div className="ml-auto h-9 w-28 animate-pulse rounded-full bg-secondary" />
      </div>
    </div>
  );
}
