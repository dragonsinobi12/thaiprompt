"use client";

import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { cardImage, isTextResult } from "@/lib/post-image";
import { ImageLightbox } from "@/components/image-lightbox";
import { PostMorph } from "@/components/post-morph";

/** กรอบสูงคงที่ก่อนรูปโหลดเสร็จ หน้าจึงไม่กระตุก และเห็นรูปครบทั้งใบพร้อมปุ่มคัดลอกในจอแรก */
const FRAME = "relative mt-5 aspect-[16/9] max-h-[42vh] min-h-[200px] w-full overflow-hidden rounded-2xl bg-secondary dark:bg-[#0c100f]";

/** รูปผลลัพธ์บนหน้าโพสต์: เห็นครบทั้งรูปตามสัดส่วนจริง กดเพื่อดูเต็มจอ — loading ใช้รูปย่อที่โหลดไว้แล้วจากการ์ด */
export function PostPicture({ id, image, title, loading }: { id: string; image: string; title: string; loading?: boolean }) {
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const alt = `ตัวอย่างผลลัพธ์: ${title}`;
  const small = cardImage(image);
  return (
    <>
      <PostMorph id={id}>
        <figure className={FRAME}>
          {/* รูปย่อรองอยู่ด้านหลังจนกว่ารูปเต็มจะมา (ยกเว้นรูปข้อความ ซึ่งรูปย่อจัดวางต่างจากรูปเต็ม) */}
          {small !== image && (loading || !isTextResult(image)) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={small} alt="" aria-hidden className="absolute inset-0 h-full w-full object-contain" />
          )}
          {!loading && (
            <button type="button" onClick={() => setZoom(true)} aria-label="ดูรูปผลลัพธ์แบบเต็มจอ" className="group absolute inset-0 cursor-zoom-in">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt={alt} fetchPriority="high" onError={() => setFailed(true)} className="h-full w-full object-contain" />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[13px] font-medium text-white">
                <Maximize2 className="h-3.5 w-3.5" /> ดูเต็มจอ
              </span>
            </button>
          )}
        </figure>
      </PostMorph>
      {zoom && <ImageLightbox src={image} alt={alt} onClose={() => setZoom(false)} />}
    </>
  );
}
