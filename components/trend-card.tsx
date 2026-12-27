import type { ReactNode } from "react";
import { Copy, Star } from "lucide-react";
import type { PostView } from "@/lib/data";
import { isTextResult } from "@/lib/post-image";
import { cn } from "@/lib/utils";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { DEMO_HINT } from "@/components/demo-badge";
import { TitleText } from "@/components/title-text";
import { TYPE_META } from "@/components/type-meta";

/** หน้าการ์ดของหน้ามาแรง ใช้ร่วมกันทุกอันดับ: รูปเต็มใบ ชื่อและตัวเลขทับด้านล่าง (ตัวครอบต้องเป็น group และ relative) */
export function TrendCardFace({ post: p, rank, priority }: { post: PostView; rank?: ReactNode; priority?: boolean }) {
  const meta = TYPE_META[p.type];
  return (
    <>
      <PostMorph id={p.id} from="post">
        <span className="absolute inset-0 block overflow-hidden">
          <PostCover post={p} tall priority={priority} className="transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
        </span>
      </PostMorph>
      {/* รูปภาพ: เงาสั้นลงบนจอกว้างให้เห็นรูปชัด · รูปที่เป็นข้อความ: คงเงาเดิมไว้ ชื่อโพสต์จึงไม่ปนกับข้อความในรูป */}
      <span aria-hidden className={cn("absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 via-35% to-transparent to-75%", p.image && !isTextResult(p.image) && "lg:via-black/65 lg:via-28% lg:to-60%")} />
      {rank}
      <span className="absolute right-3 top-3 flex flex-col items-end gap-1 text-[12px] font-semibold text-white">
        {/* ส่วนใหญ่เป็น Prompt จึงติดป้ายเฉพาะชนิดอื่น */}
        {p.type !== "prompt" && <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5"><meta.Icon className="hidden h-3 w-3 sm:block" /> {meta.label}</span>}
        {p.author.demo && <span className="rounded-full border border-dashed border-white/60 bg-black/65 px-2 py-px" title={DEMO_HINT}>จำลอง</span>}
      </span>
      <span className="absolute inset-x-0 bottom-0 block p-3.5 text-white">
        <span className="line-clamp-2 text-[15.5px] font-semibold leading-snug drop-shadow"><TitleText>{p.title}</TitleText></span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-white/80 sm:gap-x-3">
          {p.type !== "extension" && <span className="inline-flex items-center gap-1"><Copy className="h-3 w-3" /> {p.copies.toLocaleString()}</span>}
          {p.votes > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-current text-yellow-300" /> {p.rating.toFixed(1)}</span>}
          <span className="max-w-full truncate">{p.ai}</span>
        </span>
      </span>
    </>
  );
}
