"use client";

import Link from "next/link";
import { setOpening, type OpeningPost } from "@/lib/client/opening-post";
import { cn } from "@/lib/utils";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { TitleText } from "@/components/title-text";

/**
 * ท่าของการ์ดสามใบ คลี่เหมือนไพ่ในมือ ใบกลางอยู่บนสุด
 * title = ระยะที่เว้นให้ใบกลาง ชื่อบนใบข้างจึงอ่านได้ครบโดยไม่ถูกบัง
 */
const POSE = [
  { at: "left-0 top-9 -rotate-6", title: "pl-3.5 pr-10 xl:pl-4 xl:pr-12", from: "120px" },
  { at: "left-1/2 top-0 z-[2] -ml-[78px] xl:-ml-[102px]", title: "px-3.5 xl:px-4", from: "0px" },
  { at: "right-0 top-9 rotate-6", title: "pl-10 pr-3.5 xl:pl-12 xl:pr-4", from: "-120px" },
];

/**
 * การ์ดบนส่วนหัวหน้าแรก: โพสต์จริงสามใบ กดเปิดได้ คลี่ออกครั้งเดียวตอนเปิดหน้า แล้วขยับเฉพาะใบที่ชี้
 * จอเล็กไม่แสดง เพื่อให้เห็นรายการ Prompt เร็วขึ้น (รูปเป็น lazy จึงไม่ถูกโหลดบนมือถือ)
 */
export function HeroCards({ posts }: { posts: OpeningPost[] }) {
  if (posts.length < 3) return null;
  return (
    <ul aria-label="ตัวอย่างโพสต์ในคลัง" className="relative hidden h-[244px] w-[420px] shrink-0 lg:block xl:h-[300px] xl:w-[548px]">
      {posts.slice(0, 3).map((p, i) => (
        <li
          key={p.id}
          style={{ "--deal-x": POSE[i].from, animationDelay: `${120 + i * 70}ms` } as React.CSSProperties}
          className={cn(
            "absolute w-[156px] animate-deal transition-transform duration-200 ease-out focus-within:z-[3] focus-within:-translate-y-2 focus-within:rotate-0 hover:z-[3] hover:-translate-y-2 hover:rotate-0 xl:w-[204px]",
            POSE[i].at,
          )}
        >
          <Link href={`/post/${p.id}`} onClick={() => setOpening(p, "hero")} className="block rounded-2xl shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)]">
            <PostMorph id={p.id} from="hero">
              <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-secondary ring-1 ring-inset ring-white/15">
                <PostCover post={p} tall />
              </span>
            </PostMorph>
            <span className={cn("absolute inset-x-0 bottom-0 rounded-b-2xl bg-gradient-to-t from-black/90 via-black/60 to-transparent pb-3.5 pt-12 text-[13.5px] font-semibold leading-snug text-white xl:text-[14.5px]", POSE[i].title)}>
              <span className="line-clamp-3"><TitleText>{p.title}</TitleText></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
