/**
 * รูปตัวอย่างผลลัพธ์ที่แนบกับโพสต์ — วางไฟล์นี้ที่ lib/post-images.ts
 *
 * ตอนนี้เก็บเป็น data URL (ย่อขนาดแล้ว) ใน localStorage ตาม id ของโพสต์ ให้สอดคล้องกับที่โพสต์เดโมเก็บอยู่
 * เมื่อเชื่อมฐานข้อมูลจริง ให้เปลี่ยน savePostImage / getPostImage เป็นการอัปโหลดไฟล์ + เก็บ URL
 */

const KEY = "tp-post-images";
type ImageMap = Record<string, string>;

export const IMAGE_ACCEPT = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_MAX_BYTES = 8 * 1024 * 1024; // ไฟล์ต้นฉบับไม่เกิน 8 MB (ก่อนย่อ)

let cache: ImageMap | null = null;

function load(): ImageMap {
  if (cache) return cache;
  if (typeof window === "undefined") return {};
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}") as ImageMap;
  } catch {
    cache = {};
  }
  return cache;
}

export function getPostImage(id: string): string | undefined {
  return load()[id];
}

/** คืน false ถ้าเก็บไม่สำเร็จ (เช่น พื้นที่ localStorage เต็ม) */
export function savePostImage(id: string, dataUrl: string): boolean {
  const map = load();
  map[id] = dataUrl;
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
    return true;
  } catch {
    delete map[id];
    return false;
  }
}

/** ย่อรูปให้กว้างไม่เกิน maxW แล้วแปลงเป็น JPEG data URL เพื่อประหยัดพื้นที่ */
export async function fileToDataUrl(file: File, maxW = 1200, quality = 0.82): Promise<string> {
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
    ctx.fillStyle = "#fff"; // PNG โปร่งใสจะได้ไม่กลายเป็นพื้นดำ
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
