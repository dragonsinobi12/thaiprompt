# ThaiPrompt v1.0

คลังแบ่งปันและเรียนรู้การเขียน Prompt ภาษาไทย — Next.js 16 · React 19 · Tailwind · NextAuth · Drizzle ORM · PostgreSQL (Neon) · Deploy บน Vercel

## เริ่มใช้งานในเครื่อง (ไม่ต้องตั้งฐานข้อมูล)
```bash
npm install
cp .env.example .env.local     # ใส่ ENABLE_DEMO_LOGIN=true เพื่อทดลองล็อกอินโดยไม่ต้องมี OAuth key
npm run dev                    # http://localhost:3000
```
ถ้าไม่ใส่ `DATABASE_URL` ระบบจะใช้ **PGlite** (PostgreSQL ที่รันในเครื่อง เก็บที่ `.pglite/`) พร้อมโพสต์ตั้งต้นอัตโนมัติ

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm test` | Unit + Integration test (65 กรณี) |
| `npm run test:unit` | Unit + Integration พร้อม coverage และไฟล์หลักฐาน (JSON / JUnit) |
| `npm run test:api` | API test 58 กรณีกับเซิร์ฟเวอร์ที่เปิดอยู่ (`-- --base <url> --readonly` สำหรับเว็บจริง) |
| `npm run test:e2e` | End-to-End test ด้วยเบราว์เซอร์จริง คอม + มือถือ พร้อมภาพหน้าจอ |
| `npm run test:moderation` | วัดความแม่นยำระบบคัดกรอง (confusion matrix, precision/recall) |
| `npm run test:perf-report` | วิเคราะห์ผล JMeter ล่าสุดเป็นรายงาน + กราฟ |
| `npm run test:report` | รวมหลักฐานทุกประเภทเป็น `test-evidence/README.md` และ `report.html` |
| `.\perf\jmeter\run-all.ps1` | Load test อัตโนมัติด้วย JMeter (ดู [`docs/PERFORMANCE_TEST.md`](docs/PERFORMANCE_TEST.md)) |
| `npm run perf` | Performance test รายรายการด้วย autocannon (รัน `npm run build && npm start` ก่อน) |
| `npm run db:generate` | สร้างไฟล์ migration หลังแก้ `lib/db/schema.ts` |
| `npm run db:migrate` | ใช้ migration + ซิงก์โพสต์ทางการกับ `DATABASE_URL` (build รันให้อัตโนมัติ) |
| `npm run db:seed:demo` | ใส่ผู้ใช้ทดสอบ + กิจกรรมจำลอง (เฉพาะฐานข้อมูลทดสอบ) |
| `npm run make-admin -- <handle>` | ตั้งผู้ใช้เป็นผู้ดูแล |

**Deploy:** ดู [`docs/DEPLOY_VERCEL_NEON.md`](docs/DEPLOY_VERCEL_NEON.md) · **ข้อมูลทดสอบ + วิธีเข้า Admin:** ดู [`docs/DEMO_DATA.md`](docs/DEMO_DATA.md)

## สิ่งที่ทำในรอบนี้ (ตามแผน 17 ข้อ)
| # | รายการ | ที่อยู่ในโค้ด |
|---|---|---|
| 1 | รูปตรงกับ Prompt จริง — ยกเลิกรูปสต็อก ใช้รูปผลลัพธ์จริง (วางไฟล์แล้วผูกอัตโนมัติ) ถ้าไม่มีจะสร้างปกจากเนื้อหา Prompt | `components/post-cover.tsx`, `docs/IMAGE_PROMPTS.md` |
| 2 | คัดกรองโพสต์ด้วย AI + คิวให้ Admin ตรวจ (อนุมัติ/ไม่อนุมัติพร้อมเหตุผล) | `/admin`, `lib/server/admin.ts` |
| 3 | หน้าสร้างโพสต์จบในหน้าเดียว แบ่งเป็น 2 ช่วง (เขียน / ช่วยให้คนหาเจอ): แม่แบบ, ปุ่มแทรกองค์ประกอบ, หมวดหมู่ อาชีพ และวิธีติดตั้ง Skill เลือกให้ก่อนจากข้อความ, ตัวอย่างการ์ด, บันทึกร่างอัตโนมัติ | `/create`, `components/create-form.tsx`, `lib/suggest-details.ts`, `lib/skill-steps.ts` |
| 4 | โหมดกลางคืน (ค่าเริ่มต้น)/กลางวัน/ตามระบบ ปรับสีให้คอนทราสต์พอ และพื้นหลังแอนิเมชันเปลี่ยนตามธีม | `app/globals.css`, `components/theme-toggle.tsx` |
| 5 | Popup เลือก Prompt ตามอาชีพ 17 อาชีพ และหมวด “อาชีพอื่นๆ” ปัด/ลากไอคอนได้ + แถบอาชีพหน้าแรก | `components/profession-picker.tsx`, `lib/professions.ts` |
| 6 | ล็อกอิน Google / Facebook / LINE แบบเก็บข้อมูลขั้นต่ำ (HMAC ของบัญชี ไม่เก็บอีเมล/token) | `lib/auth.ts`, `lib/server/users.ts` |
| 7 | Back-end PostgreSQL (Neon) + RESTful API 30+ endpoints | `lib/db/schema.ts`, `app/api/**` |
| 8 | Knowledge Base กฎหมายไทย + OpenAI Moderation (ข้อความและรูป) | `lib/moderation/*`, `/guidelines` |
| 9 | จัดการ Workload: แคชฟีดร่วม, โครงหน้าระหว่างโหลด, ดัชนีค้นหา/เรียง, แบ่งหน้า, rate limit, ย่อรูป, หยุด WebGL นอกจอ | `docs/TESTING_AND_WORKLOAD.md`, `docs/PERFORMANCE_TEST.md` |
| 10 | Unit / Integration / E2E / Performance test (JMeter) | `tests/`, `perf/jmeter/`, `scripts/perf.ts` |
| 11 | โปรไฟล์โชว์ผลงานแบบแกลเลอรี (ติดตาม, สถิติ, ตัวกรอง, เรียงลำดับ, เหรียญตรา) | `/u/[handle]`, `components/profile-showcase.tsx` |
| 12 | หน้า Trending แบบตารางภาพพร้อมอันดับ คำนวณแบบ time-decay | `/trending`, `components/trending-grid.tsx` |
| 13 | ระบบ Reward: XP, 9 เลเวล, เหรียญตรา, อันดับ 7/30 วัน/ตลอดกาล, รางวัลฟรี + รางวัลผู้สนับสนุน | `/rewards`, `lib/rewards.ts` |
| 14 | เงื่อนไขการใช้บริการ / นโยบายความเป็นส่วนตัว / แนวทางชุมชน + บังคับกดยอมรับ (มีเวอร์ชัน) | `/terms`, `/privacy`, `/guidelines`, `/welcome` |
| 15 | แก้พื้นหลัง Hero ไม่ขยับบนคอม | `components/hero.tsx`, `components/ui/animated-gradient.tsx` |
| 16 | ตรวจทานบัค/ช่องโหว่ | `docs/SECURITY_REVIEW.md` |
| 17 | ใช้งานได้จริงครบวงจร: สมัคร→ยอมรับเงื่อนไข→โพสต์→คัดกรอง→ให้ดาว/บันทึก/คอมเมนต์/รายงาน→XP | ทั้งระบบ |

## โครงสร้าง
```
app/                 หน้าเว็บ (App Router) และ app/api/** (RESTful API)
components/          UI — ui/ (ปุ่ม, modal, carousel, animated-gradient)
lib/db/              schema, ตัวเชื่อม Neon/PGlite, sync เนื้อหาทางการ
lib/server/          บริการฝั่งเซิร์ฟเวอร์: posts, users, session, xp, admin, community, ratelimit, storage
lib/moderation/      Knowledge Base (kb.ts), ตัวตรวจกฎ (rules.ts), OpenAI (openai.ts)
lib/client/          fetch wrapper, hook ดึงโพสต์, ย่อรูป
drizzle/             ไฟล์ SQL migration
scripts/             migrate, seed, make-admin, perf, k6
perf/                JMeter test plan + สคริปต์รันอัตโนมัติ + ข้อมูลจำลองสำหรับทดสอบโหลด
tests/               Vitest (unit/integration), api/ (API test), e2e/ (Playwright), moderation-eval/, report/
test-evidence/       หลักฐานการทดสอบล่าสุด (อ่าน test-evidence/README.md)
.github/workflows/   CI รันเทสต์อัตโนมัติทุกครั้งที่ push
docs/                คู่มือ deploy, รายการรูป, การทดสอบ, ความปลอดภัย
```

## สถาปัตยกรรม (3-Tier บน Vercel)
```
Browser (Next.js/React, Tailwind)
   │  HTTPS + JWT cookie (NextAuth)
   ▼
Vercel Functions — Next.js Route Handlers (RESTful API)
   ├─ Auth (Google/Facebook/LINE)        ├─ Moderation: Knowledge Base → OpenAI → Admin queue
   ├─ Posts/Ratings/Comments/Bookmarks   ├─ Rewards (XP/Level/Leaderboard)
   └─ Rate limit                         └─ Vercel Blob (รูป)
   │  SQL (Drizzle ORM, pooled)
   ▼
Neon Serverless PostgreSQL
```
