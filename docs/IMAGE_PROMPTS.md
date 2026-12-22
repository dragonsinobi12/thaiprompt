# รายการรูปที่ต้องสร้าง (ข้อ 1: รูปให้ตรงกับ Prompt จริง)

**วิธีใช้:** สร้างรูปตามตาราง → ตั้งชื่อไฟล์ตามคอลัมน์ "ไฟล์" → วางไว้ที่ `public/images/posts/` → commit แล้ว deploy ใหม่
ระบบจะผูกรูปกับโพสต์ให้อัตโนมัติตอน build (ดู `lib/db/sync.ts`) — ไม่ต้องแก้โค้ด

- ขนาดแนะนำ: **1600 × 900 px (16:9)** · รองรับ `.webp` `.png` `.jpg` (แนะนำ `.webp` ไม่เกิน 400 KB)
- โพสต์ที่ยังไม่มีรูป ระบบจะสร้าง "ปกตัวอักษร" จากเนื้อหา Prompt ให้เอง (ไม่ใช้รูปสต็อกที่ไม่เกี่ยวข้องอีกแล้ว)
- **กติกาความถูกต้อง:** รูปต้องเป็นผลลัพธ์ที่ได้จาก Prompt นั้นจริง ๆ (ตรงกับชื่อ AI ที่ระบุ) ห้ามมีข้อมูลส่วนบุคคลจริง

---

## ⚡ สร้างอัตโนมัติด้วย API (แนะนำ)
สคริปต์ `scripts/ai-results.ts` ส่ง Prompt ของแต่ละโพสต์ (ใส่ข้อมูลตัวอย่างในตาราง B แล้ว) ไปยัง AI ตัวเดียวกับแท็กของโพสต์ผ่าน API แบบ OpenAI-compatible แล้วบันทึกผลลัพธ์จริง
1. ใส่คีย์ใน `.env.local` (ไฟล์นี้ไม่ถูก commit):
   ```
   AI_BASE_URL=https://gen.ai.kku.ac.th/api/v1
   AI_API_KEY=sk_...
   ```
2. `npm run ai:results -- models` — ดูโมเดลที่ใช้ได้ และโมเดลที่สคริปต์จะเลือกให้แต่ละแท็ก (ChatGPT / Claude / Gemini / สร้างภาพ)
3. `npm run ai:results -- run` — โพสต์สร้างภาพได้ไฟล์ `public/images/posts/<id>.png` ทันที · โพสต์ข้อความได้คำตอบจริงที่ `scripts/ai-results/<id>.json`
4. `npm run ai:results -- render` — แปลงคำตอบข้อความเป็นภาพ 1600×900 (ใช้ Edge/Chrome ในเครื่อง) ระบุชื่อโมเดลและ Prompt ที่ส่งไว้ในภาพ
5. เปิดดูรูปทุกไฟล์ก่อน แล้ว commit ทั้ง `public/images/posts/` และ `scripts/ai-results/*.json` (เก็บไว้เป็นหลักฐานว่าได้จาก AI ตัวไหน เมื่อไร)

ทำซ้ำเฉพาะบางโพสต์: `npm run ai:results -- run p9 p11` แล้ว `npm run ai:results -- render p9 p11`
โพสต์ที่แท็กเป็นเครื่องมือที่ API ไม่มี (เช่น Copilot, Extension) สคริปต์จะข้ามให้ ต้องแคปจากเครื่องมือจริง หรือเปลี่ยนแท็กใน `scripts/seed-data.ts` ให้ตรงกับ AI ที่ใช้จริง

---

## A. Prompt สร้างภาพ — ใช้ Prompt ในโพสต์ได้เลย (สำคัญที่สุด)

| ไฟล์ | AI | Prompt ที่ใช้สร้าง (คัดลอกไปวาง) |
|---|---|---|
| `p3.webp` | Midjourney | `hand-drawn illustration of a small Thai village by a canal at morning, soft pastel color palette, gentle natural lighting, children's book style, warm and friendly atmosphere, subtle paper texture, clean composition with generous negative space --ar 16:9 --style raw` |
| `p5.webp` | Midjourney | `professional product photo of a glass bottle of Thai herbal body lotion standing on a smooth beige stone pedestal, soft diffused studio light from the left, subtle shadow, minimal pastel background, a few fresh lemongrass leaves placed naturally, high detail, e-commerce hero shot --ar 16:9 --style raw` |
| `p12.webp` | Midjourney | `minimal flat vector logo for a small Thai coffee shop named "Baan Kafae", a simple coffee cup combined with a stylized Thai lotus line art, two colors only (deep green and cream), clean geometric shapes, centered on plain white background, no gradients, no mockup --ar 16:9 --style raw` |
| `p14.webp` | Gemini | `Create a bold YouTube thumbnail background about "เที่ยวเชียงใหม่ 3 วัน งบ 3,000": vibrant mountain viewpoint at sunrise in Northern Thailand, strong contrast, a clear empty area on the left third for large headline text, cinematic lighting, sharp focus, 16:9 aspect ratio, no text in the image` |

> ถ้าไม่มี Midjourney ใช้ Gemini / ChatGPT (สร้างภาพ) แทนได้ แต่ต้องแก้แท็ก AI ของโพสต์ใน `scripts/seed-data.ts` ให้ตรงกับเครื่องมือที่ใช้จริง

## B. Prompt ข้อความ — แคปหน้าจอผลลัพธ์จริงจาก AI

ใช้ Prompt ในโพสต์ + ข้อมูลตัวอย่างด้านล่าง (ข้อมูลสมมติ ไม่มีข้อมูลส่วนบุคคล) แล้ว **แคปหน้าจอคำตอบของ AI** ตัดให้เป็น 16:9
เคล็ดลับ: เปิดโหมดมืดในแอป AI จะเข้ากับธีมเว็บ และซูมหน้าจอ 125% ให้ตัวอักษรอ่านง่ายบนการ์ด

| ไฟล์ | AI | ข้อมูลตัวอย่างที่ใส่แทน [ ... ] |
|---|---|---|
| `p1.webp` | ChatGPT | วางข่าวประชาสัมพันธ์สาธารณะ 1 ชิ้น (เช่น ข่าวจากเว็บหน่วยงานราชการ) |
| `p2.webp` | Claude | "เรียนคุณลูกค้า ขอแจ้งว่าของจะส่งช้า 3 วันเพราะรถขนส่งเสีย ขอโทษด้วยนะคะ" |
| `p4.webp` | Copilot | โค้ด Python 6-8 บรรทัด เช่น ฟังก์ชันหาค่าเฉลี่ยจากลิสต์ |
| `p6.webp` | ChatGPT | สินค้า: ครีมกันแดดเนื้อบางเบา · จุดเด่น: SPF50, ไม่เหนียว, กันน้ำ · ลูกค้า: วัยทำงาน 25-35 ปี |
| `p7.webp` | Gemini | วิทยาศาสตร์ เรื่องวัฏจักรน้ำ · ป.5 · 35 คน |
| `p8.webp` | ChatGPT | ย่อหน้าเนื้อหาบทเรียนสั้น ๆ 1 ย่อหน้า (จำนวนข้อ 5) |
| `p9.webp` | Claude | วิชา: ชีววิทยา · หัวข้อ: การสังเคราะห์ด้วยแสง (แคปช่วงที่ AI เริ่มถามคำถามแรก) |
| `p10.webp` | ChatGPT | บันทึกการประชุมสมมติ 8-10 บรรทัด |
| `p11.webp` | Claude | โค้ด Express สั้น ๆ ที่ต่อ SQL ด้วยการบวกสตริง (ตัวอย่างช่องโหว่ SQL injection) |
| `p13.webp` | ChatGPT | หัวข้อ: 3 เมนูอาหารกล่องประหยัดสำหรับวัยทำงาน · ผู้ชม: พนักงานออฟฟิศ |
| `p15.webp` | Claude | ตำแหน่ง: Junior Graphic Designer (ข้อมูลบริษัทสมมติ) |
| `p16.webp` | ChatGPT | ตารางยอดขายสมมติ 6 เดือน × 4 สินค้า |
| `p17.webp` | Claude | หัวข้อ: การป้องกันการหกล้มในผู้สูงอายุ |
| `p18.webp` | Claude | หัวข้อ: การใช้ Generative AI ในการเรียนรู้ของนักศึกษาไทย |
| `p19.webp` | Gemini | ร้านกาแฟเล็ก ๆ หน้ามหาวิทยาลัย · คู่แข่ง: ร้านกาแฟเครือข่ายใหญ่ |
| `p20.webp` | Claude | เมนูร้านอาหารไทย 3 รายการพร้อมคำบรรยาย |
| `p21.webp` | ChatGPT | สวนสาธารณะ 16:30-17:30 · กล้องมิเรอร์เลส + เลนส์ 50mm · ลุคธรรมชาติ |
| `p22.webp` | ChatGPT | ตำแหน่ง: Customer Success · ทักษะ: การสื่อสาร การแก้ปัญหา |

## C. สกิลเสริม AI และ AI Insight

| ไฟล์ | สิ่งที่ต้องแคป |
|---|---|
| `k1.webp`–`k4.webp` | ไฟล์ที่ได้จริงจาก Skill (Word, PowerPoint, Excel, PDF) |
| `k5.webp` | หน้าจอ Claude ขณะใช้ skill-creator ถามรายละเอียดของงาน |
| `k6.webp` | หน้า Skills ใน ChatGPT |
| `k7.webp` | หน้าจอ Gemini CLI หลังสั่ง `/skills list` |
| `a1.webp` | (ไม่บังคับ) ภาพเปรียบเทียบคำตอบ 2 แบบ "ไม่ระบุรูปแบบ" vs "ระบุเป็นตาราง" |
| `a2.webp` | (ไม่บังคับ) แคปหน้าจอที่ AI ถามกลับ 3 คำถามก่อนตอบ |

---

## D. (ไม่บังคับ) ไอคอนอาชีพแบบ 3D สำหรับ Popup เลือกอาชีพ

ตอนนี้ไอคอนสร้างจากโค้ด (ไล่สี + ไอคอนเส้น) ใช้งานได้แล้ว ถ้าต้องการไอคอนแบบภาพ 3D ให้สร้างด้วย Prompt ชุดเดียวกันเพื่อให้สไตล์เหมือนกันทุกไฟล์:

```
3D glossy app icon of [OBJECT], soft clay render, rounded square tile with [COLOR] gradient background,
subtle top highlight, centered, front view, minimal, no text, high quality, 1024x1024
```

| ไฟล์ (`public/images/professions/`) | OBJECT | COLOR |
|---|---|---|
| `student.png` | a graduation cap on a stack of books | blue |
| `teacher.png` | a small school building with a flag | green |
| `office.png` | a briefcase with a document | purple |
| `marketer.png` | a megaphone with sparkles | pink |
| `seller.png` | a small shop storefront with awning | amber |
| `developer.png` | code brackets on a laptop | cyan |
| `designer.png` | a painter palette with brush | rose |
| `creator.png` | a clapperboard with play button | orange |
| `writer.png` | a fountain pen nib | violet |
| `hr.png` | three people avatars | green |
| `finance.png` | a calculator with coins | teal |
| `health.png` | a stethoscope with a heart | red |
| `researcher.png` | a flask with bubbles | indigo |
| `founder.png` | a rocket launching | yellow |
| `photographer.png` | a camera | slate gray |

เมื่อวางไฟล์แล้ว เพิ่มรายการใน `lib/profession-images.ts` เช่น `student: "/images/professions/student.png",`

---

## E. (ไม่บังคับ) รูปประจำหมวด — ใช้อัตโนมัติเมื่อโพสต์ไม่มีรูปผลลัพธ์

ตอนนี้ระบบมี **ภาพประกอบประจำหมวดที่วาดจากโค้ดอยู่แล้ว** (สีและไอคอนต่างกันตามหมวด) ใช้งานได้ทันทีโดยไม่ต้องมีไฟล์
ถ้าต้องการภาพสวยกว่านี้ ให้สร้างรูปตาม Prompt ด้านล่าง (สไตล์เดียวกันทุกหมวด) วางที่ `public/images/categories/` แล้วเพิ่มบรรทัดใน `lib/category-art.ts` → `CATEGORY_IMAGES` เช่น `docs: "/images/categories/docs.webp",`

ขนาด 1600 × 900 px (16:9) · วางวัตถุหลักไว้ **ครึ่งบน** ของภาพ เพราะการ์ดหน้า Trending จะมีชื่อโพสต์ทับครึ่งล่าง

```
Soft 3D illustration of [SCENE], glossy clay style, floating objects, [COLOR] gradient background,
gentle studio lighting, minimal and clean, centered composition in the upper half, empty lower third,
no text, no letters, 16:9
```

| ไฟล์ | หมวด | SCENE | COLOR |
|---|---|---|---|
| `docs.webp` | งาน/เอกสาร | a neat stack of documents, an envelope and a checklist clipboard | purple to blue |
| `marketing.webp` | การตลาด | a megaphone with floating hearts, a hashtag symbol and a rising arrow | pink to orange |
| `code.webp` | เขียนโค้ด | a laptop showing curly braces with a small bug and a terminal window | cyan to green |
| `image.webp` | รูปภาพ | a picture frame with mountains, a paint palette and a brush | rose to violet |
| `learning.webp` | การเรียน | an open book with a graduation cap and a glowing light bulb | blue to sky blue |
| `translate.webp` | แปลภาษา | two speech bubbles facing each other with a small globe | violet to pink |
| `video.webp` | วิดีโอ/คอนเทนต์ | a clapperboard, a play button and a microphone | orange to red |
| `business.webp` | ธุรกิจ | a rising line chart with stacked coins and a target | gold to green |
