# การทดสอบ (ข้อ 10) และการจัดการ Workload (ข้อ 9)

## 1. Unit + Integration Test — `npm test`
ใช้ **Vitest** และ **PGlite** (PostgreSQL จริงที่รันในหน่วยความจำ ใช้ไฟล์ migration ชุดเดียวกับ Neon) — ไม่ต้องตั้งฐานข้อมูลก็รันได้

| ไฟล์ | ครอบคลุม | จำนวน |
|---|---|---|
| `tests/moderation.test.ts` | ตรวจเลขบัตรประชาชนไทย (checksum), เบอร์โทร, อีเมล, Luhn · กฎ Knowledge Base (พนัน, มัลแวร์, jailbreak, CSAM, PII) · กันการเลี่ยงคำด้วยการเว้นวรรค · ลิงก์ส่วนเสริม · แปลผล OpenAI Moderation · โพสต์ทางการทุกชิ้นต้องผ่าน | 17 |
| `tests/rewards.test.ts` | เลเวล/XP, เหรียญตรา, สูตร Trending (time decay), กติกาตรวจข้อมูล (zod) | 9 |
| `tests/integration.test.ts` | ผู้ใช้เก็บแค่ HMAC · วงจรชีวิตโพสต์ (เผยแพร่/รอตรวจ/ถูกบล็อก/อนุมัติ) · สิทธิ์ AI Insight · คะแนน · บุ๊กมาร์ก · นับคัดลอกไม่ซ้ำ · คอมเมนต์ที่มี PII · ค้นหา/กรองอาชีพ/กัน SQL injection · XP รายวัน · โหมดฝึกซ้อม · รับรางวัลตามเลเวล · อันดับ · ติดตาม · rate limit · รายงานโพสต์ | 18 |

เพิ่มภายหลัง: `hardening` 9, `improvements` 15, `search` 9 (ค้นหาภาษาไทย), `suggest-details` 13 (เลือกหมวดหมู่ อาชีพ และ AI ให้), `create-form` 7

ผลล่าสุด 26 ธ.ค. 2026: **110/110 ผ่าน** ดูทุกชุดได้ที่ [`TEST_ROUND_2026-12-26.md`](TEST_ROUND_2026-12-26.md)

## 2. End-to-End (เบราว์เซอร์จริง) — Playwright
ทดสอบระหว่างพัฒนาด้วย Chromium: หน้าแรก (ธีมมืด/สว่าง/มือถือ), แอนิเมชันพื้นหลังขยับ (รวมกรณี reduced-motion), Popup อาชีพ, Trending, ล็อกอิน → หน้าต้อนรับ/ยอมรับเงื่อนไข → สร้างโพสต์ในหน้าเดียว (เดิม 4 ขั้น) + อัปโหลดรูป → ให้ดาว/บันทึก/คอมเมนต์ → โพสต์เสี่ยงเข้าคิว → โพสต์ผิดกฎถูกบล็อกพร้อมเหตุผล → โปรไฟล์ → รางวัล → ฝึกซ้อม → ตั้งผู้ดูแลและอนุมัติโพสต์ — **24/24 ขั้นผ่าน** ไม่มี error ใน console (ยกเว้น 422 ที่ตั้งใจให้เกิดจากโพสต์ผิดกฎ)

## 3. Performance Test

**Load test แบบจำลองผู้ใช้จริงด้วย JMeter (หลัก):** ดู [`docs/PERFORMANCE_TEST.md`](PERFORMANCE_TEST.md) — test plan, สคริปต์รันอัตโนมัติ, ผลก่อน/หลังปรับปรุง

### 3.1 ทดสอบรายรายการด้วย autocannon — `npm run perf`
`scripts/perf.ts` ใช้ **autocannon** ยิงแต่ละ endpoint (ค่าเริ่มต้น 20 connections × 10 วินาที) และเทียบกับงบเวลา (latency budget) ที่ p97.5

ผลบนเครื่องพัฒนา (production build + PGlite ใน process เดียว, 10 connections × 5 วินาที):

ตารางนี้เป็นผลรอบก่อน ส่วนการเทียบก่อนและหลังของวันที่ 26 ธ.ค. 2026 อยู่ใน [`TEST_ROUND_2026-12-26.md`](TEST_ROUND_2026-12-26.md)

| Endpoint | req/s | p50 ms | p97.5 ms | p99 ms | errors |
|---|---|---|---|---|---|
| health (DB ping) | 407 | 22 | 52 | 62 | 0 |
| feed: popular | 205 | 43 | 102 | 113 | 0 |
| feed: trending | 221 | 39 | 89 | 101 | 0 |
| feed: search | 247 | 37 | 79 | 88 | 0 |
| feed: profession | 314 | 28 | 58 | 68 | 0 |
| post detail page | 86 | 111 | 158 | 217 | 0 |
| trending page (cached) | 86 | 109 | 154 | 222 | 0 |
| home page (static) | 752 | 11 | 27 | 31 | 0 |
| leaderboard | 390 | 23 | 49 | 73 | 0 |

ทุก endpoint อยู่ในงบเวลา และไม่มี error — **ควรรันซ้ำบน Vercel + Neon จริง** เพื่อใส่ในรายงาน:
```bash
PERF_URL=https://<โดเมน>.vercel.app PERF_CONNECTIONS=20 npm run perf
# หรือทดสอบแบบเพิ่มผู้ใช้ทีละขั้น 0→50 คน (ต้องติดตั้ง k6)
k6 run -e BASE=https://<โดเมน>.vercel.app scripts/k6-load.js
```
ก่อนทดสอบโหลดบนฐานข้อมูลทดสอบ ใส่ข้อมูลจำลองได้ด้วย `DATABASE_URL=... npm run db:seed:demo` (ห้ามใช้กับฐานข้อมูลจริง)

## 4. การจัดการ Workload (ข้อ 9)
| ชั้น | สิ่งที่ทำ | ไฟล์ |
|---|---|---|
| หน้าเว็บ | โครงหน้าระหว่างโหลด (loading.tsx) ให้หน้าที่ดึงข้อมูลจากเซิร์ฟเวอร์ กดเมนูแล้วเปลี่ยนหน้าทันที · หน้าแรก/เงื่อนไข/แนวทาง เป็น static (สร้างตอน build) · หน้า Trending แคชผลลัพธ์ 60 วินาที · อันดับแคชที่ CDN 60 วินาที | `app/trending/page.tsx`, `app/api/leaderboard` |
| ฟีด | หน้าแรกส่งการ์ดมากับ HTML ผู้เยี่ยมชมจึงไม่เรียก API ซ้ำ · แคชฟีดสาธารณะร่วมกัน 30 วินาที + ล้างทันทีเมื่อมีโพสต์ใหม่ (ข้อมูลเฉพาะตัวดึงสด) · แบ่งหน้า (12 รายการ + โหลดเพิ่ม) · ยกเลิกคำขอเก่าเมื่อเปลี่ยนตัวกรอง (AbortController) · อัปเดตแบบ optimistic | `lib/server/feed-cache.ts`, `lib/client/use-posts.ts`, `lib/store.tsx` |
| ฐานข้อมูล | Index ตามรูปแบบการค้น (สถานะ+เวลา, ประเภท, ผู้เขียน, หมวด, GIN สำหรับอาชีพ) · ดัชนี trigram สำหรับค้นหา · ดัชนีเรียงยอดนิยม/ล่าสุด/คะแนนสูง · คะแนนมาแรงคำนวณครั้งเดียวต่อ query · อ่านข้อมูลครั้งเดียวต่อ request (React.cache) · ตัวนับแบบ denormalized (ไม่ต้อง COUNT ทุกครั้ง) · สถิติรายวันสำหรับ Trending แทนการเก็บทุกเหตุการณ์ · connection pool เล็กเหมาะกับ serverless + pooler ของ Neon | `lib/db/schema.ts`, `lib/db/index.ts` |
| ป้องกันโหลดเกิน | Rate limit ที่เก็บในฐานข้อมูล (ทำงานถูกต้องข้าม instance) ทุก endpoint ที่เขียนข้อมูล · นับคัดลอก/ยอดวิวไม่ซ้ำต่อคนต่อวัน | `lib/server/ratelimit.ts` |
| รูปภาพ | การ์ดใช้รูปย่อใน `public/images/posts/card` (สร้างด้วย `npm run images:card`) · ย่อรูปในเบราว์เซอร์ก่อนอัปโหลด (≤1600px, WebP) · เก็บบน Vercel Blob/CDN · cache 1 ปี | `lib/client/image.ts`, `lib/server/storage.ts` |
| AI Moderation | ตรวจด้วยกฎก่อน ถ้าผิดชัดเจนไม่เรียก AI (ประหยัดเวลา/โควตา) · timeout 8 วินาที ถ้า AI ล่มส่งเข้าคิวผู้ดูแลแทนการปล่อยผ่าน | `lib/moderation/index.ts` |
| กราฟิก | WebGL พื้นหลังเรนเดอร์ที่ 60% ความละเอียด และหยุดเมื่อเลื่อนพ้นจอ/สลับแท็บ | `components/ui/animated-gradient.tsx` |
| ฟอนต์ | โฮสต์เอง (ไม่เรียก Google Fonts) โหลดเฉพาะชุดอักษรไทย/ละตินที่ใช้ | `public/fonts`, `app/globals.css` |
