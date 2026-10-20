"use client";

export const IMAGE_ACCEPT = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_MAX_SOURCE = 15 * 1024 * 1024;

/** ย่อรูปในเบราว์เซอร์ก่อนอัปโหลด (ลดแบนด์วิดท์และพื้นที่จัดเก็บ) — กว้างไม่เกิน maxW, บีบเป็น WebP/JPEG */
export async function shrinkImage(file: File, maxW = 1600, quality = 0.85): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("load"));
      el.src = url;
    });
    const scale = Math.min(1, maxW / img.naturalWidth);
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const toBlob = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
    const blob = (await toBlob("image/webp")) ?? (await toBlob("image/jpeg"));
    if (!blob) throw new Error("encode");
    // เบราว์เซอร์บางตัวคืน PNG เมื่อไม่รองรับ webp — ตรวจขนาดแล้วลองเป็น JPEG
    if (blob.type === "image/png" && blob.size > 1.5 * 1024 * 1024) {
      const j = await toBlob("image/jpeg");
      if (j) return j;
    }
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
