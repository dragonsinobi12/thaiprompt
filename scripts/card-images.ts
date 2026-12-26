/**
 * สร้างรูปย่อสำหรับการ์ดจากรูปผลลัพธ์ใน public/images/posts → public/images/posts/card/<id>.webp
 * รันใหม่ทุกครั้งที่เพิ่มหรือเปลี่ยนรูป:  npm run images:card   (sharp มากับ Next.js อยู่แล้ว)
 *
 * - รูปภาพ: ย่อให้พอดีการ์ด
 * - ภาพผลลัพธ์ที่เป็นข้อความ (.png ขนาด 1600×900 จาก scripts/ai-results-render.ts): ตัดเฉพาะช่วงต้นของกล่องคำตอบ
 *   วางเป็นแผ่นกระดาษบนพื้นสีประจำหมวด — ถ้าย่อทั้งภาพ ตัวหนังสือจะเล็กจนอ่านไม่ออกและซ้ำกับชื่อบนการ์ด
 */
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";
import { artFor } from "../lib/category-art";
import { SEED_POSTS } from "./seed-data";

const SRC = "public/images/posts";
const OUT = join(SRC, "card");
const W = 760;
const H = 428;
/** แผ่นกระดาษบนการ์ด (ล้นขอบล่าง) และช่วงคำตอบที่ตัดมาจากภาพเต็ม */
const SHEET = { x: 72, y: 56, w: 616, r: 20 };
const PAD = 28;
const ANSWER = { left: 645, top: 84, width: SHEET.w - PAD * 2, height: H - SHEET.y - PAD };
const PAPER = "#131b18";

const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`);

async function textCard(src: string, hue: [string, string]) {
  const back = svg(`
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hue[0]}"/><stop offset="1" stop-color="${hue[1]}"/></linearGradient>
      <radialGradient id="l" cx=".1" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#000" flood-opacity=".45"/></filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="#000" opacity=".26"/><rect width="${W}" height="${H}" fill="url(#l)"/>
    <rect x="${SHEET.x}" y="${SHEET.y}" width="${SHEET.w}" height="${H}" rx="${SHEET.r}" fill="${PAPER}" filter="url(#s)"/>
    <rect x="${SHEET.x + 0.75}" y="${SHEET.y + 0.75}" width="${SHEET.w - 1.5}" height="${H}" rx="${SHEET.r}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1.5"/>`);
  // จางขอบขวาและล่าง ให้เห็นว่าเป็นตัวอย่างบางส่วน
  const fade = svg(`
    <defs>
      <linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${PAPER}" stop-opacity="0"/><stop offset="1" stop-color="${PAPER}"/></linearGradient>
      <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAPER}" stop-opacity="0"/><stop offset="1" stop-color="${PAPER}"/></linearGradient>
    </defs>
    <rect x="${SHEET.x + SHEET.w - PAD - 90}" y="${SHEET.y + 8}" width="92" height="${H}" fill="url(#r)"/>
    <rect x="${SHEET.x + 2}" y="${H - 96}" width="${SHEET.w - 4}" height="96" fill="url(#b)"/>`);
  const answer = await sharp(src).extract(ANSWER).toBuffer();
  return sharp(back).composite([{ input: answer, left: SHEET.x + PAD, top: SHEET.y + PAD }, { input: fade, left: 0, top: 0 }]);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  let before = 0;
  let after = 0;
  for (const f of readdirSync(SRC).filter((x) => /\.(png|webp|jpe?g)$/i.test(x))) {
    const { name, ext } = parse(f);
    const src = join(SRC, f);
    const dst = join(OUT, `${name}.webp`);
    const m = await sharp(src).metadata();
    const isText = ext === ".png" && m.width === 1600 && m.height === 900;
    const cat = SEED_POSTS.find((p) => p.id === name)?.category ?? "";
    const img = isText ? await textCard(src, artFor(cat).hue) : sharp(src).resize(W, H, { fit: "cover" });
    await img.webp({ quality: isText ? 84 : 78 }).toFile(dst);
    before += statSync(src).size;
    after += statSync(dst).size;
  }
  console.log(`รูปเต็ม ${(before / 1024).toFixed(0)} KB → รูปบนการ์ด ${(after / 1024).toFixed(0)} KB`);
}

void main();
