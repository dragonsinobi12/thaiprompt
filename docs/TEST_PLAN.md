# แผนและหลักฐานการทดสอบ ThaiPrompt

ผลล่าสุดทั้งหมดอยู่ที่ [`test-evidence/README.md`](../test-evidence/README.md) (เปิด `test-evidence/report.html` ในเบราว์เซอร์เพื่อดูภาพหน้าจอและกราฟ)

รอบ 26 ธ.ค. 2026 (หน้าสร้างโพสต์แบบใหม่) อยู่ที่ [`TEST_ROUND_2026-12-26.md`](TEST_ROUND_2026-12-26.md)

## ระดับการทดสอบ และสิ่งที่ตอบวัตถุประสงค์งานวิจัย

| ระดับ | เครื่องมือ | จำนวนกรณี | วัดอะไร | วัตถุประสงค์ (Oral ข้อ 2.1) |
|---|---|---|---|---|
| Unit & Integration | Vitest + PostgreSQL ในหน่วยความจำ (migration ชุดเดียวกับ production) | 65 | ตรรกะธุรกิจ, กฎคัดกรอง, XP/รางวัล, ความถูกต้องของข้อมูล, race condition | 1, 2, 3, 4 |
| API Test | `tests/api/run.ts` ยิง HTTP จริง | 58 | สถานะ HTTP, การตรวจข้อมูลเข้า, สิทธิ์, CSRF, rate limit, security headers | 2, 5 |
| End-to-End | Playwright (Chromium) คอม 1366×820 + มือถือ Pixel 7 | 10 × 2 อุปกรณ์ | เส้นทางผู้ใช้จริงผ่านหน้าเว็บ, ไม่มี error ใน console, ไม่ล้นจอ | 2, 4, 5 |
| ความแม่นยำการคัดกรอง | `tests/moderation-eval` ชุดข้อมูลติดป้ายล่วงหน้า | 60 (+ชุด block ที่เตรียมเอง) | accuracy, false positive, precision/recall | 3, 5 |
| Performance | Apache JMeter บนเว็บจริง + `perf/analyze.ts` | 7 หน้า × 3 ระดับ | p95 ต่อหน้า ≤ 1.5 วินาที, error < 1%, ความสามารถในการขยาย | 5 |
| Regression | Vitest | ตามประเด็น | ยืนยันว่าบั๊กที่แก้ไม่กลับมา (เทียบก่อน/หลัง) | 5 |

## กลุ่มกรณีทดสอบ API (รหัสใน `test-evidence/api/report.md`)
- **SYS** ระบบ: health check, security headers
- **READ** อ่านข้อมูลโดยไม่ล็อกอิน: ฟีด 3 แบบ, ค้นหาภาษาไทย, กรองอาชีพ, แบ่งหน้า, โพสต์/โปรไฟล์ที่ไม่มีอยู่ → 404
- **VAL** ตรวจข้อมูลเข้า: ค่าเกินขอบเขต → 400, คำค้นแบบ SQL injection
- **SEC** ความปลอดภัย: CSRF (ไม่มี Origin / Origin ภายนอก) → 403, ไม่ล็อกอิน → 401, cron รหัสผิด → 401
- **USR** ผู้ใช้: ล็อกอิน, ต้องยอมรับเงื่อนไขก่อน, โพสต์ปกติ/ซ้ำ/มี PII/ผิดกฎ, ดาว, บันทึก, คัดลอกซ้ำ, คอมเมนต์, รายงาน, ติดตาม, โหมดฝึก, อัปโหลดรูปจริง/ปลอม, body ใหญ่เกิน, JSON ผิด
- **RL** จำกัดอัตรา: โพสต์ครั้งที่ 6 ใน 10 นาที → 429
- **ADM** ผู้ดูแล: คิวตรวจ, อนุมัติ, ระบบแจ้งเตือนข้อผิดพลาด, งานบำรุงรักษา, cron

## วิธีรันซ้ำ (ในเครื่อง)
```powershell
# 1) ฐานข้อมูลทดสอบ (PostgreSQL ในเครื่อง หรือ Neon branch แยก) แล้วตั้งค่า
$env:DATABASE_URL="postgres://..."; $env:NEXTAUTH_SECRET="local-secret-123456"; $env:NEXTAUTH_URL="http://localhost:3000"
$env:ENABLE_DEMO_LOGIN="true"; $env:CRON_SECRET="local-cron-secret-123456"
npm run build; npm start            # หน้าต่างที่ 1
# 2) หน้าต่างที่ 2 (ตั้งค่า env ชุดเดียวกัน)
npm run test:unit
npm run test:api
npm run test:e2e
npm run test:moderation
npm run test:perf-report            # ใช้ผล JMeter ล่าสุดใน perf/jmeter/results
npm run test:report                 # รวมทุกอย่าง → test-evidence/README.md + report.html
```
**ห้าม** รัน `test:api` แบบเต็มหรือ `test:e2e` แบบเต็มกับเว็บจริง เพราะจะสร้างโพสต์/บัญชีทดสอบ
สำหรับเว็บจริงใช้แบบอ่านอย่างเดียว:
```powershell
npm run test:api -- --base https://thaiprompt.vercel.app --readonly --out test-evidence/api-production
$env:E2E_BASE="https://thaiprompt.vercel.app"; npx playwright test --grep "@readonly"
```

## ข้อจำกัดที่ควรระบุในรายงาน
- การประเมินการคัดกรองวัดเฉพาะชั้นกฎ ไม่รวม OpenAI (ชั้นที่ 2) และชุดข้อมูลยังเล็ก (60 ตัวอย่าง) — ควรขยายเป็น 200+ ตัวอย่างพร้อมผู้ติดป้าย 2 คน
- ตัวอย่างกลุ่ม block ไม่เก็บใน repository (ไฟล์ `tests/moderation-eval/block-samples.local.json` ที่เตรียมเอง)
- Performance test ทดสอบเฉพาะการอ่าน และเป็นผลก่อนย้ายฐานข้อมูลไปสิงคโปร์ ควรรันซ้ำแล้วเทียบ
- ยังไม่มีการทดสอบกับผู้ใช้จริง (แผนภาคการศึกษาที่ 2)

## การนำผลไปต่อยอด
1. กรณีคัดกรองผิดใน `test-evidence/moderation/report.md` → ปรับฐานความรู้ แล้ววัดซ้ำด้วยชุดข้อมูลเดิม (เทียบก่อน/หลัง)
2. หน้าที่ p95 สูงสุด (รางวัล/โปรไฟล์) → เป้าหมายแรกของการแคชเพิ่ม
3. ทุกบั๊กที่พบจากผู้ใช้จริงในเทอม 2 → เขียนเทสต์ regression ก่อนแก้ (แบบเดียวกับ reward-race)
4. ผล CI ทุกรอบเก็บใน Artifacts → ใช้ติดตามจำนวนเทสต์และ coverage ตามเวลา
