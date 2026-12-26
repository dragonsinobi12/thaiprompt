"use client";

import { useParams } from "next/navigation";
import { openingFor } from "@/lib/client/opening-post";
import { Shell } from "@/components/shell";
import { POST_TITLE } from "@/components/post-detail";
import { PostPicture } from "@/components/post-picture";
import { TitleText } from "@/components/title-text";

/** ระหว่างรอข้อมูล: แสดงชื่อและรูปของการ์ดที่เพิ่งกดทันที ส่วนที่เหลือเป็นโครงขนาดเท่าของจริง หน้าจึงไม่กระตุก */
export default function Loading() {
  const { id } = useParams<{ id: string }>();
  const p = openingFor(id)?.post;
  const b = "animate-pulse rounded-lg bg-secondary";
  return (
    <Shell width="content">
      <div role="status" aria-busy="true">
        <span className="sr-only">กำลังโหลด…</span>
        <div className="mb-3 h-9" />
        {p ? <h1 className={POST_TITLE}><TitleText>{p.title}</TitleText></h1> : <div className={`${b} h-10 w-3/4`} />}
        <div className={`${b} mt-2.5 h-4 w-1/2`} />
        <div className="mt-5 flex h-10 items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-full bg-secondary" />
          <div className={`${b} h-4 w-40`} />
        </div>
        {p?.image ? <PostPicture id={id} image={p.image} title={p.title} loading /> : !p && <div className="mt-5 aspect-[16/9] max-h-[42vh] w-full animate-pulse rounded-2xl bg-secondary" />}
        <div className="mt-5 h-64 animate-pulse rounded-2xl bg-card" />
      </div>
    </Shell>
  );
}
