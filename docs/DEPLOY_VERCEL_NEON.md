# Deploy ThaiPrompt บน Vercel + Neon (ทีละขั้น)

## 1) Push โค้ดขึ้น GitHub
```bash
git push origin <branch>      # แล้ว merge เข้า main เมื่อพร้อม
```

## 2) สร้างฐานข้อมูล Neon จาก Vercel
1. Vercel → เลือกโปรเจ็ค → **Storage** → **Create Database** → เลือก **Neon (Serverless Postgres)**
2. Region: เลือก **Singapore (ap-southeast-1)** ให้ใกล้ผู้ใช้ไทยและใกล้ฟังก์ชันของ Vercel
3. กด **Connect** กับโปรเจ็ค (เลือกทุก environment) → Vercel จะเพิ่ม `DATABASE_URL`, `DATABASE_URL_UNPOOLED` ให้อัตโนมัติ
4. ตั้ง **Function Region** ของ Vercel เป็น Singapore (`sin1`) ด้วย: Settings → Functions → Function Region

> ไม่ต้องรัน migrate เอง — คำสั่ง `npm run build` จะรัน `scripts/migrate.ts` ก่อน build ทุกครั้ง (สร้างตาราง + ใส่โพสต์ทางการ + รางวัล)

## 3) (แนะนำ) Vercel Blob สำหรับเก็บรูป
Storage → Create → **Blob** → Connect → ได้ `BLOB_READ_WRITE_TOKEN` อัตโนมัติ
(ถ้าข้าม รูปจะเก็บในฐานข้อมูล ใช้ทดสอบได้ แต่ Neon free มีพื้นที่จำกัด)

## 4) Environment Variables (Settings → Environment Variables)
| ตัวแปร | ค่า |
|---|---|
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` |
| `ACCOUNT_HASH_SECRET` | `openssl rand -base64 32` (ตั้งครั้งเดียว ห้ามเปลี่ยน) |
| `NEXTAUTH_URL` | `https://<โดเมน>.vercel.app` |
| `OPENAI_API_KEY` | key จาก platform.openai.com (Moderation ใช้ฟรี) |
| `ADMIN_BOOTSTRAP_TOKEN` | รหัสยาว ≥ 12 ตัว สำหรับตั้งผู้ดูแลคนแรก |
| `ENABLE_DEMO_LOGIN` | `true` ระหว่างทดสอบที่ยังไม่มี OAuth key → เปลี่ยนเป็น `false` ก่อนเปิดจริง |
| `GOOGLE_*`, `FACEBOOK_*`, `LINE_*` | ดูข้อ 5 |

## 5) ตั้งค่า Social Login
ตั้ง Callback/Redirect URL เป็น `https://<โดเมน>/api/auth/callback/<provider>` https://thaiprompt.vercel.app/api/auth/callback/

| Provider | ที่สร้าง key | ขอบเขตสิทธิ์ที่ใช้ (ข้อมูลขั้นต่ำ) |
|---|---|---|
| Google | console.cloud.google.com → APIs & Services → Credentials → OAuth client ID (Web) | `openid profile` (ไม่ขออีเมล) |
| Facebook | developers.facebook.com → Create App → Facebook Login | `public_profile` เท่านั้น · ต้องสลับแอปเป็น Live |
| LINE | developers.line.biz → Provider → Channel ประเภท LINE Login | `openid profile` (ไม่ต้องขอสิทธิ์อีเมล) |

## 6) Deploy แล้วตั้งผู้ดูแล
1. Redeploy → เปิดเว็บ → เข้าสู่ระบบ → ยอมรับเงื่อนไข
2. ไปที่ `/admin` → ใส่ `ADMIN_BOOTSTRAP_TOKEN` → กลายเป็นผู้ดูแล
3. (แนะนำ) ลบ `ADMIN_BOOTSTRAP_TOKEN` ออกจาก env แล้ว Redeploy

## 7) ตรวจสุขภาพระบบ
- `https://<โดเมน>/api/health` → `{"ok":true,"db":"up"}`
- หน้า `/admin` แสดงสถานะ OpenAI Moderation และที่เก็บรูป

## เพิ่มรูปให้โพสต์ทางการ
วางไฟล์ที่ `public/images/posts/<id>.webp` ตาม `docs/IMAGE_PROMPTS.md` → commit → deploy (ระบบผูกรูปให้อัตโนมัติ)

## ปัญหาที่พบบ่อย
| อาการ | วิธีแก้ |
|---|---|
| Build ล้มที่ `[migrate]` | ตรวจว่า Neon เชื่อมกับ environment นั้น (Preview/Production) แล้ว |
| ล็อกอินแล้วเด้งกลับหน้า login พร้อม error Configuration | ยังไม่ตั้ง `NEXTAUTH_SECRET` หรือ `NEXTAUTH_URL` ไม่ตรงโดเมน |
| ผู้ใช้เดิมกลายเป็นบัญชีใหม่ | มีการเปลี่ยน `ACCOUNT_HASH_SECRET`/`NEXTAUTH_SECRET` — ตั้งค่าเดิมกลับ |
| อัปโหลดรูปแล้วรูปไม่ขึ้น | ตั้ง Blob แล้วหรือยัง / ไฟล์ต้องเป็น JPG/PNG/WebP |
