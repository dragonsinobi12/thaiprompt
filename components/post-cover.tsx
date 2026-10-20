"use client";

import { useState } from "react";
import type { PostView } from "@/lib/data";
import { cn } from "@/lib/utils";
import { CategoryArtwork } from "@/components/category-art";


/**
 * ปกโพสต์: ใช้รูปผลลัพธ์จริงที่ผู้เขียนแนบ ถ้าไม่มีจะใช้ภาพประกอบประจำหมวดของ Prompt อัตโนมัติ
 * (ดู lib/category-art.ts — วางรูปประจำหมวดเองได้)
 */
export function PostCover({ post, className, priority, showSnippet = true, tall }: { post: Pick<PostView, "image" | "cat" | "type" | "body" | "title">; className?: string; priority?: boolean; showSnippet?: boolean; tall?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (post.image && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={post.image}
        alt={`ตัวอย่างผลลัพธ์: ${post.title}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailed(true)}
        className={cn("absolute inset-0 h-full w-full object-cover", className)}
      />
    );
  }
  // ไม่มีรูปผลลัพธ์ → ใช้ภาพประกอบประจำหมวดอัตโนมัติ
  return <CategoryArtwork cat={post.cat} seed={post.title} className={className} compact={!showSnippet} tall={tall} />;
}
