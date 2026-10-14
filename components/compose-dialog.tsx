"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { CATEGORIES, TAGS_AI, TITLE_MAX, TITLE_WARN } from "@/lib/data";
import { IMAGE_ACCEPT, IMAGE_MAX_BYTES, fileToDataUrl, savePostImage } from "@/lib/post-images";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

const field = "w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-[15px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";
const lines = (v: string) => v.split("\n").map((s) => s.trim()).filter(Boolean);

export function ComposeDialog() {
  const { composeOpen, closeCompose, createPost, toast } = useApp();
  const router = useRouter();
  const [type, setType] = useState<"prompt" | "extension">("prompt");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pros, setPros] = useState("");
  const [steps, setSteps] = useState("");
  const [diff, setDiff] = useState("1");
  const [ai, setAi] = useState(TAGS_AI[0]);
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [image, setImage] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState("");
  const [imgBusy, setImgBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (composeOpen) {
      setType("prompt"); setTitle(""); setBody(""); setPros(""); setSteps(""); setDiff("1");
      setImage(null); setImgErr(""); setImgBusy(false); setDrag(false);
    }
  }, [composeOpen]);

  const pick = async (file?: File | null) => {
    if (!file) return;
    setImgErr("");
    if (!IMAGE_ACCEPT.includes(file.type)) return setImgErr("รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP");
    if (file.size > IMAGE_MAX_BYTES) return setImgErr("ไฟล์ใหญ่เกิน 8 MB ลองลดขนาดรูปก่อนแนบ");
    setImgBusy(true);
    try {
      setImage(await fileToDataUrl(file));
    } catch {
      setImgErr("เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์อื่น");
    } finally {
      setImgBusy(false);
    }
  };

  const n = title.length;
  const ready = n > 0 && body.trim().length > 0 && !!image && !imgBusy;

  const submit = () => {
    if (!ready || !image) return;
    const id = createPost({
      type, title: title.trim(), body: body.trim(), cat, ai,
      pros: lines(pros).slice(0, 3), steps: lines(steps), difficulty: parseInt(diff, 10),
    });
    closeCompose();
    if (id) {
      if (!savePostImage(id, image)) toast("เผยแพร่แล้ว แต่เก็บรูปไม่สำเร็จ (พื้นที่จัดเก็บเต็ม) จึงใช้รูปปกของหมวดแทน");
      router.push(`/post/${id}`);
    }
  };

  return (
    <Modal open={composeOpen} onClose={closeCompose} title="สร้างโพสต์ใหม่" description="เลือกประเภทเนื้อหาให้ตรงกับสิ่งที่คุณจะแบ่งปัน เพื่อให้ผู้อ่านเจอได้ถูกหมวด" className="max-w-xl">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold">ประเภทเนื้อหา</label>
          <div className="grid grid-cols-2 gap-2.5">
            {([["prompt", "Prompt", "ข้อความคำสั่งที่คัดลอกไปใช้ได้ทันที"], ["extension", "Extension", "ส่วนเสริม พร้อมวิธีติดตั้งแบบย่อ"]] as const).map(([k, l, d]) => (
              <button key={k} aria-pressed={type === k} onClick={() => setType(k)} className={cn("rounded-2xl border p-3 text-left transition-colors", type === k ? "border-primary bg-primary/10" : "border-border hover:border-primary/40")}>
                <b className="block text-sm">{l}</b><small className="text-xs text-muted-foreground">{d}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-dashed border-border bg-background/40 p-3">
          <p className="mb-1 text-[11.5px] text-muted-foreground">ตัวอย่างการแสดงบนการ์ด</p>
          {image && (
            <div className="relative mb-2 aspect-[2/1] overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" className="h-full w-full object-cover" />
            </div>
          )}
          <p className={cn("line-clamp-2 text-[15px] font-semibold leading-snug", !title && "font-normal text-muted-foreground")}>{title || "ชื่อโพสต์จะแสดงที่นี่"}</p>
        </div>

        <div>
          <label htmlFor="cTitle" className="mb-1.5 block text-sm font-semibold">ชื่อโพสต์ <span className="ml-1 text-xs font-normal text-muted-foreground">สั้น กระชับ บอกว่าใช้ทำอะไร</span></label>
          <input id="cTitle" className={field} value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} placeholder={type === "prompt" ? "เช่น สรุปรายงานประชุมเป็นหัวข้อย่อย" : "เช่น ส่วนเสริมบันทึกแชตเป็นโฟลเดอร์"} />
          <div className={cn("mt-1 flex justify-between text-xs", n >= TITLE_MAX ? "font-semibold text-destructive" : n >= TITLE_WARN ? "text-primary" : "text-muted-foreground")}>
            <span>{n >= TITLE_MAX ? "ถึงความยาวสูงสุดแล้ว ชื่อที่ยาวกว่านี้จะถูกตัดบนการ์ด" : n >= TITLE_WARN ? "ใกล้ถึงความยาวสูงสุด" : ""}</span>
            <span>{n}/{TITLE_MAX}</span>
          </div>
        </div>

        <div>
          <label htmlFor="cBody" className="mb-1.5 block text-sm font-semibold">{type === "prompt" ? "เนื้อหา Prompt" : "รายละเอียดส่วนเสริม"}</label>
          <textarea id="cBody" className={cn(field, "min-h-[120px] resize-y")} value={body} onChange={(e) => setBody(e.target.value)} placeholder={type === "prompt" ? "วางข้อความ Prompt ที่ใช้ได้จริง ระบุจุดที่ผู้ใช้ต้องแทนค่าด้วย [ ]" : "อธิบายว่าส่วนเสริมนี้ช่วยอะไร และแก้ปัญหาอะไรให้ผู้ใช้"} />
        </div>

        <div>
          <label htmlFor="cImage" className="mb-1.5 block text-sm font-semibold">
            รูปตัวอย่างผลลัพธ์ <span className="ml-1 text-xs font-normal text-destructive">จำเป็น</span>
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              {type === "prompt" ? "ภาพผลลัพธ์ที่ได้จริงจาก Prompt นี้" : "ภาพหน้าจอขณะใช้งานส่วนเสริมนี้"}
            </span>
          </label>
          <input
            id="cImage"
            ref={fileRef}
            type="file"
            accept={IMAGE_ACCEPT.join(",")}
            className="sr-only"
            onChange={(e) => {
              void pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {image ? (
            <div className="relative overflow-hidden rounded-2xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="ตัวอย่างผลลัพธ์ที่แนบ" className="max-h-56 w-full bg-background/60 object-contain" />
              <div className="absolute right-2 top-2 flex gap-1.5">
                <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white hover:bg-black/85">เปลี่ยนรูป</button>
                <button type="button" onClick={() => { setImage(null); setImgErr(""); }} aria-label="ลบรูปที่แนบ" className="grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white hover:bg-black/85">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files?.[0]); }}
              disabled={imgBusy}
              className={cn(
                "flex w-full flex-col items-center gap-1.5 rounded-2xl border border-dashed px-4 py-6 text-center transition-colors",
                drag ? "border-primary bg-primary/10" : "border-border bg-background/40 hover:border-primary/50",
              )}
            >
              <ImagePlus className="h-6 w-6 text-primary" />
              <b className="text-sm">{imgBusy ? "กำลังประมวลผลรูป…" : "คลิกเพื่อเลือกรูป หรือวางไฟล์ที่นี่"}</b>
              <small className="text-xs text-muted-foreground">JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB</small>
            </button>
          )}
          {imgErr && <p role="alert" className="mt-1.5 text-xs font-semibold text-destructive">{imgErr}</p>}
        </div>

        {type === "extension" && (
          <>
            <div>
              <label htmlFor="cPros" className="mb-1.5 block text-sm font-semibold">สรุปข้อดี <span className="ml-1 text-xs font-normal text-muted-foreground">ไม่เกิน 3 ข้อ บรรทัดละข้อ</span></label>
              <textarea id="cPros" className={cn(field, "min-h-[76px]")} value={pros} onChange={(e) => setPros(e.target.value)} placeholder={"ค้นแชตเก่าได้\nใช้ฟรี"} />
            </div>
            <div>
              <label htmlFor="cSteps" className="mb-1.5 block text-sm font-semibold">ขั้นตอนการติดตั้งแบบย่อ <span className="ml-1 text-xs font-normal text-muted-foreground">บรรทัดละขั้น</span></label>
              <textarea id="cSteps" className={cn(field, "min-h-[90px]")} value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={"เปิด Chrome Web Store\nกดเพิ่มในเบราว์เซอร์\nรีเฟรชหน้าเว็บ"} />
            </div>
            <div>
              <label htmlFor="cDiff" className="mb-1.5 block text-sm font-semibold">ความยากของการติดตั้ง</label>
              <select id="cDiff" className={field} value={diff} onChange={(e) => setDiff(e.target.value)}>
                <option value="1">ง่าย — ติดตั้งแล้วใช้ได้เลย</option>
                <option value="2">ปานกลาง — ต้องตั้งค่าเล็กน้อย</option>
                <option value="3">ยาก — ต้องตั้งค่าหลายขั้น</option>
              </select>
            </div>
          </>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cAI" className="mb-1.5 block text-sm font-semibold">แท็กประเภท AI</label>
            <select id="cAI" className={field} value={ai} onChange={(e) => setAi(e.target.value)}>{TAGS_AI.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <div>
            <label htmlFor="cCat" className="mb-1.5 block text-sm font-semibold">หมวดหมู่การใช้งาน</label>
            <select id="cCat" className={field} value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          {n > 0 && body.trim().length > 0 && !image && !imgBusy && (
            <span className="mr-auto text-xs text-muted-foreground">แนบรูปตัวอย่างผลลัพธ์ก่อนจึงจะเผยแพร่ได้</span>
          )}
          <Button variant="outline" onClick={closeCompose}>ยกเลิก</Button>
          <Button onClick={submit} disabled={!ready}>เผยแพร่</Button>
        </div>
      </div>
    </Modal>
  );
}