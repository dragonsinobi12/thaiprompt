"use client";

import { useState } from "react";
import type { PostView } from "@/lib/data";
import { cn } from "@/lib/utils";
import { TYPE_META } from "@/components/type-meta";

const CAT_HUE: Record<string, [string, string]> = {
  "งาน/เอกสาร": ["#7C3AED", "#2563EB"],
  การตลาด: ["#DB2777", "#F97316"],
  เขียนโค้ด: ["#0891B2", "#059669"],
  รูปภาพ: ["#E11D48", "#9333EA"],
  การเรียน: ["#2563EB", "#0EA5E9"],
  แปลภาษา: ["#9333EA", "#DB2777"],
  "วิดีโอ/คอนเทนต์": ["#EA580C", "#DC2626"],
  ธุรกิจ: ["#CA8A04", "#16A34A"],
};

/**
 * ปกโพสต์: ใช้รูปผลลัพธ์จริงที่ผู้เขียนแนบ ถ้าไม่มีจะสร้างปกตัวอักษรจากเนื้อหา Prompt เอง
 * (ไม่ใช้รูปสต็อกที่ไม่เกี่ยวกับเนื้อหา)
 */
export function PostCover({ post, className, priority, showSnippet = true }: { post: Pick<PostView, "image" | "cat" | "type" | "body" | "title">; className?: string; priority?: boolean; showSnippet?: boolean }) {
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
  const [a, b] = CAT_HUE[post.cat] ?? ["#059669", "#0891B2"];
  const meta = TYPE_META[post.type];
  const lines = post.body.replace(/"""/g, "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 4);
  return (
    <div aria-hidden className={cn("absolute inset-0 overflow-hidden", className)} style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}>
      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:14px_14px]" />
      <meta.Icon className="absolute -bottom-6 -right-4 h-36 w-36 rotate-[-12deg] text-white/15" />
      {showSnippet && (
        <div className="absolute inset-x-4 top-12 rounded-xl border border-white/25 bg-black/20 p-3 font-mono text-[11.5px] leading-relaxed text-white/90 backdrop-blur-sm">
          {lines.map((l, i) => (
            <p key={i} className="truncate">{l}</p>
          ))}
        </div>
      )}
    </div>
  );
}
