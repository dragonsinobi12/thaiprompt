"use client";

import { useState } from "react";
import type { PostView } from "@/lib/data";
import { cardImage, hasTextSpace, isTextResult } from "@/lib/post-image";
import { cn } from "@/lib/utils";
import { CategoryArtwork } from "@/components/category-art";

/**
 * ปกโพสต์บนการ์ด: ใช้รูปผลลัพธ์จริงที่ผู้เขียนแนบ (รูปย่อก่อน ถ้าไม่มีใช้รูปเต็ม) ถ้าไม่มีรูปใช้ภาพประกอบประจำหมวด
 * (ดู lib/category-art.ts — วางรูปประจำหมวดเองได้)
 */
export function PostCover({ post, className, priority, compact, tall, wide }: { post: Pick<PostView, "image" | "cat" | "title">; className?: string; priority?: boolean; compact?: boolean; tall?: boolean; wide?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = post.image && [cardImage(post.image), post.image].find((s) => !failed.includes(s));
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={`ตัวอย่างผลลัพธ์: ${post.title}`}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        onError={() => setFailed((f) => [...f, src])}
        className={cn("absolute inset-0 h-full w-full object-cover", tall && isTextResult(post.image!) && "object-[16%_50%]", hasTextSpace(post.image!) && (tall ? "object-[62%_50%]" : wide && "object-[90%_50%]"), className)}
      />
    );
  }
  return <CategoryArtwork cat={post.cat} seed={post.title} className={className} compact={compact} tall={tall} />;
}
