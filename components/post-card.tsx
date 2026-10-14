"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bookmark, BookmarkCheck } from "lucide-react";
import type { Post } from "@/lib/data";
import { AUTHOR_AVATARS } from "@/lib/data";
import { CATEGORY_IMAGES, IMG, POST_COVERS } from "@/lib/images";
import { getPostImage } from "@/lib/post-images";
import { oneLineSnippet, diffLabel } from "@/lib/format";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/avatar";
import { SmartImage } from "@/components/smart-image";
import { Stars } from "@/components/stars";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { TYPE_META } from "@/components/type-meta";

/** รูปปกของโพสต์: รูปตัวอย่างผลลัพธ์ที่ผู้เขียนแนบ → รูปปกจำลองของโพสต์ → รูปประจำหมวด */
export const coverFor = (p: Post) => getPostImage(p.id) ?? POST_COVERS[p.id] ?? (p.type === "ai" ? IMG.aiAbstract : CATEGORY_IMAGES[p.cat] ?? IMG.circuit);

export function PostCard({ post: p }: { post: Post }) {
  const { toggleBookmark } = useApp();
  const router = useRouter();
  const meta = TYPE_META[p.type];
  const isExt = p.type === "extension";

  return (
    <article
      className={cn(
        "group glass flex h-full w-full flex-col overflow-hidden rounded-2xl border-l-[3px] transition-all hover:border-primary/70 hover:shadow-[0_0_0_1px_hsl(var(--primary)/0.5),0_14px_40px_-14px_hsl(var(--primary)/0.4)]",
        meta.border,
      )}
    >
      <Link href={`/post/${p.id}`} className="flex min-w-0 flex-1 flex-col" aria-label={p.title}>
        <div className="relative aspect-[2/1] w-full shrink-0 overflow-hidden md:aspect-auto md:h-56 lg:aspect-[16/9] lg:h-auto">
          <SmartImage src={coverFor(p)} alt="" sizes="(max-width:1023px) 100vw, 50vw" className="transition-transform duration-500 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        </div>
        <div className="min-w-0 flex-1 p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 py-0.5 text-[11.5px] font-bold tracking-wide", meta.text)}>
              <meta.Icon className="h-3 w-3" /> {meta.label}
            </span>
            <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <Avatar name={p.author.name} src={AUTHOR_AVATARS[p.author.handle]} className="h-5 w-5 text-[10px]" />
              โดย {p.author.name}
            </span>
            {p.author.badge && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-background">{p.author.badge}</span>}
            {p.type === "ai" && (
              <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[11.5px] text-muted-foreground">สร้างโดยระบบ · ตรวจแล้ว</span>
            )}
          </div>
          <h3 className="mb-2 line-clamp-2 text-[16.5px] font-semibold leading-snug">{p.title}</h3>
          <div className="mb-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">#{p.ai}</span>
            <span className="rounded-full bg-pink-500/15 px-2.5 py-0.5 text-xs font-medium text-pink-700 dark:text-pink-300">#{p.cat}</span>
          </div>
          <p className="mb-3 line-clamp-2 text-[13.5px] text-muted-foreground">{oneLineSnippet(p.body)}</p>
          {isExt && (
            <div className="mb-2.5 flex items-center gap-2 text-[12.5px] text-muted-foreground">
              ความยากติดตั้ง
              <span className="inline-flex gap-1">
                {[1, 2, 3].map((i) => (
                  <span key={i} className={cn("h-[7px] w-[7px] rounded-full", i <= (p.difficulty ?? 1) ? "bg-type-ext" : "bg-border")} />
                ))}
              </span>
              {diffLabel(p.difficulty)}
            </div>
          )}
          {p.type !== "ai" ? (
            <div className="flex items-center gap-2">
              <Stars rating={p.rating} />
              <span className="text-[12.5px] text-muted-foreground">
                <b className="font-semibold text-foreground/80">{p.rating ? p.rating.toFixed(1) : "–"}</b>
                {isExt ? ` · ${p.votes} คนให้คะแนน` : ` · ใช้แล้ว ${p.copies.toLocaleString()} ครั้ง`}
              </span>
            </div>
          ) : (
            <div className="text-[12.5px] text-muted-foreground">
              <span className="font-medium text-type-ai">ปรับปรุงรายสัปดาห์</span> · ใช้แล้ว {p.copies.toLocaleString()} ครั้ง
            </div>
          )}
        </div>
      </Link>

      <div className="mt-auto flex gap-2 border-t border-border p-3.5">
        {isExt ? (
          <Button className="min-w-0 flex-1" size="sm" onClick={() => router.push(`/post/${p.id}`)}>
            วิธีติดตั้ง <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <CopyButton id={p.id} size="sm" className="min-w-0 flex-1" />
        )}
        <Button variant={p.bookmarked ? "soft" : "outline"} size="sm" className="min-w-0 flex-1" aria-pressed={p.bookmarked} onClick={() => toggleBookmark(p.id)}>
          {p.bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          {p.bookmarked ? "บันทึกแล้ว" : "บันทึก"}
        </Button>
      </div>
    </article>
  );
}