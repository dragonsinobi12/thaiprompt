# งานบำรุงรักษาอัตโนมัติ + ระบบแจ้งเตือนข้อผิดพลาด

## 1) งานล้างข้อมูลรายวัน (Vercel Cron)
`vercel.json` ตั้งให้ Vercel เรียก `GET /api/cron/maintenance` ทุกวันเวลา 03:00 น. (เวลาไทย) ซึ่งจะ
- ลบแถว `rate_limits` ที่หมดอายุเกิน 2 วัน (ตัวนับวิว/คัดลอกจะไม่โตไม่สิ้นสุด)
- ลบรูปที่อัปโหลดแล้วไม่ได้ผูกกับโพสต์ใดเกิน 24 ชม. ทั้งในฐานข้อมูลและ Vercel Blob
- ลบบันทึกข้อผิดพลาดที่แก้แล้วและเก่ากว่า 30 วัน

**ตั้งค่าครั้งเดียว:** Vercel → Project → Settings → Environment Variables → เพิ่ม `CRON_SECRET` = ข้อความสุ่มยาว ≥ 16 ตัว (Production) → Redeploy
Vercel จะส่ง `Authorization: Bearer <CRON_SECRET>` ให้เอง ถ้าไม่ตั้ง endpoint จะตอบ 401 ทุกครั้ง (ปลอดภัยไว้ก่อน)
ดูประวัติการรันได้ที่ Vercel → Project → Settings → Cron Jobs และผู้ดูแลกด "รันงานบำรุงรักษาตอนนี้" ได้ที่ `/admin` → แท็บ **ข้อผิดพลาด**

## 2) Error monitoring
ข้อผิดพลาดจาก 4 แหล่งถูกบันทึกลงตาราง `error_events` (migration `0005_error_events`)

| แหล่ง | จับจาก |
|---|---|
| API | ข้อผิดพลาด 500 ใน `api()` (`lib/server/http.ts`) |
| หน้าเว็บ | `instrumentation.ts` → `onRequestError` ของ Next.js |
| เบราว์เซอร์ | `components/error-reporter.tsx` → `POST /api/client-errors` (จำกัด 10 ครั้ง/นาที) |
| งานตามรอบ | `/api/cron/maintenance` |

- ข้อผิดพลาดแบบเดียวกันรวมเป็นแถวเดียว (fingerprint จากแหล่ง + path + ข้อความ) แล้วนับจำนวนครั้ง
- ตัดอีเมล เบอร์โทร เลข 13 หลัก รหัสผ่านฐานข้อมูล และ API key ออกจากข้อความก่อนบันทึก
- ดูและกด "แก้แล้ว" ได้ที่ `/admin` → แท็บ **ข้อผิดพลาด** (เกิดซ้ำหลังแก้ → เปิดใหม่อัตโนมัติ)

**แจ้งเตือนทันที (ไม่บังคับ):** ตั้ง `ALERT_WEBHOOK_URL` เป็น Discord webhook (Server Settings → Integrations → Webhooks → Copy URL) หรือ Slack incoming webhook
ระบบส่งข้อความเมื่อเกิดข้อผิดพลาดใหม่ และเมื่อเกิดซ้ำครบ 10 / 100 / 1,000 ครั้ง (ไม่ส่งถี่จนรบกวน)

## 3) CI (GitHub Actions)
`.github/workflows/ci.yml` รันทุกครั้งที่ push ไป main หรือเปิด Pull Request
1. **quality** — TypeScript + Unit/Integration test (coverage) + ประเมินการคัดกรอง
2. **e2e** — ตั้ง PostgreSQL ชั่วคราว → build → API test 58 กรณี → End-to-End test บนคอมและมือถือ

ดูผลที่แท็บ **Actions** ของ GitHub; ไฟล์หลักฐานของแต่ละรอบดาวน์โหลดได้จาก **Artifacts** ท้ายหน้ารอบนั้น
CI ใช้ค่าลับเฉพาะสำหรับทดสอบ (ไม่ใช้ค่าจริงของ production) จึงไม่ต้องตั้ง Secrets ใน GitHub
