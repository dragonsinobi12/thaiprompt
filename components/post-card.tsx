"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, Bookmark, BookmarkCheck, FlaskConical } from "lucide-react";
import type { PostView } from "@/lib/data";
import { oneLineSnippet, diffLabel, thaiDate } from "@/lib/format";
import { professionById } from "@/lib/professions";
import { useApp, usePatched } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DemoBadge } from "@/components/demo-badge";
import { Avatar } from "@/components/avatar";
import { Stars } from "@/components/stars";
import { CopyButton } from "@/components/copy-button";
import { PostCover } from "@/components/post-cover";
import { StatusBadge } from "@/components/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { TYPE_META } from "@/components/type-meta";

export function PostCard({ post }: { post: PostView }) {
  const p = usePatched(post);
  const { toggleBookmark } = useApp();
  const meta = TYPE_META[p.type];
  const isExt = p.type === "extension";
  const profs = p.professions.map(professionById).filter(Boolean).slice(0, 2);

  return (
    <article
      className={cn(
        "group glass flex h-full w-full flex-col overflow-hidden rounded-2xl border-l-[3px] transition-all hover:border-primary/70 hover:shadow-[0_0_0_1px_hsl(var(--primary)/0.45),0_14px_40px_-14px_hsl(var(--primary)/0.35)]",
        meta.border,
      )}
    >
      <Link href={`/post/${p.id}`} className="flex min-w-0 flex-1 flex-col" aria-label={p.title}>
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-secondary">
          <PostCover post={p} className="transition-transform duration-500 group-hover:scale-105" />
          {p.status !== "published" && <StatusBadge status={p.status} className="absolute left-3 top-3 shadow" />}
        </div>
        <div className="min-w-0 flex-1 p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 py-0.5 text-[11.5px] font-bold tracking-wide", meta.text)}>
              <meta.Icon className="h-3 w-3" /> {meta.label}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <Avatar name={p.author.name} src={p.author.image} frame={p.author.frame} emblem={false} className="h-5 w-5 text-[10px]" />
              <span className="truncate">{p.author.name}</span>
              {p.author.official && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="บัญชีทางการ" />}
              {p.author.demo && <DemoBadge />}
            </span>
            {p.type === "ai" && (
              <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[11.5px] text-muted-foreground">โดยทีมงาน</span>
            )}
          </div>
          <h3 className="mb-2 line-clamp-2 text-[16.5px] font-semibold leading-snug">{p.title}</h3>
          <div className="mb-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-accent/12 px-2.5 py-0.5 text-xs font-medium text-accent">#{p.ai}</span>
            <span className="rounded-full bg-pink-500/12 px-2.5 py-0.5 text-xs font-medium text-pink-700 dark:text-pink-300">#{p.cat}</span>
            {profs.map((x) => (
              <span key={x!.id} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">{x!.short}</span>
            ))}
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
              {diffLabel(p.difficulty ?? undefined)}
            </div>
          )}
          {p.type !== "ai" ? (
            <div className="flex items-center gap-2">
              <Stars rating={p.rating} />
              <span className="text-[12.5px] text-muted-foreground">
                <b className="font-semibold text-foreground/80">{p.votes ? p.rating.toFixed(1) : "ยังไม่มีคะแนน"}</b>
                {p.votes ? ` (${p.votes})` : ""}{!isExt && ` · คัดลอก ${p.copies.toLocaleString()} ครั้ง`}
              </span>
            </div>
          ) : (
            <div className="text-[12.5px] text-muted-foreground">
              คัดลอก {p.copies.toLocaleString()} ครั้ง
            </div>
          )}
          <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-muted-foreground">
            {p.tested && (
              <span className="inline-flex items-center gap-1 font-semibold text-type-prompt">
                <FlaskConical className="h-3.5 w-3.5" /> ทดสอบกับ {p.tested.model}
              </span>
            )}
            {p.tested && <span aria-hidden>·</span>}
            <span>{p.updatedAt > p.createdAt ? "อัปเดต" : "เผยแพร่"} {thaiDate(p.updatedAt)}</span>
          </p>
        </div>
      </Link>

      <div className="mt-auto flex gap-2 border-t border-border p-3.5">
        {isExt ? (
          <Link href={`/post/${p.id}`} className={buttonVariants({ size: "sm", className: "min-w-0 flex-1" })}>
            วิธีติดตั้ง <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <CopyButton post={p} size="sm" className="min-w-0 flex-1" />
        )}
        <Button
          variant={p.bookmarked ? "soft" : "outline"}
          size="sm"
          className="min-w-0 flex-1"
          aria-pressed={p.bookmarked}
          disabled={p.status !== "published"}
          onClick={() => void toggleBookmark(p)}
        >
          {p.bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          {p.bookmarked ? "บันทึกแล้ว" : "บันทึก"}
        </Button>
      </div>
    </article>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="glass overflow-hidden rounded-2xl">
      <div className="aspect-[16/9] animate-pulse bg-secondary" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-secondary" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-secondary" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-secondary" />
      </div>
    </div>
  );
}
