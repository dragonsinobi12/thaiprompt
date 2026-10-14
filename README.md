# ThaiPrompt (Next.js 14 · Tailwind · TypeScript · shadcn structure)

คลังแบ่งปันและเรียนรู้การเขียน Prompt ภาษาไทย — ปรับปรุง UX/UI จากเดโม HTML เดิม พร้อม Social Login (Google / Facebook / LINE) และพร้อม Deploy บน Vercel

## เริ่มใช้งาน

```bash
npm install
cp .env.example .env.local     # แล้วใส่ค่า (อย่างน้อย NEXTAUTH_SECRET)
npm run dev                    # http://localhost:3000
```

ยังไม่มี OAuth key ก็ทดลองได้ทันที: ปุ่ม **"เข้าสู่ระบบเดโม"** จะแสดงอัตโนมัติ (`ENABLE_DEMO_LOGIN=true`)

## ตั้งค่า Social Login

ตั้ง Redirect/Callback URL เป็น `{โดเมนของคุณ}/api/auth/callback/{provider}` เช่น `http://localhost:3000/api/auth/callback/google`

| Provider | ที่สร้าง key | ตัวแปร env | callback |
|---|---|---|---|
| Google | console.cloud.google.com → APIs & Services → Credentials → OAuth client (Web) | `GOOGLE_CLIENT_ID/SECRET` | `/api/auth/callback/google` |
| Facebook | developers.facebook.com → สร้างแอป → เพิ่มผลิตภัณฑ์ Facebook Login | `FACEBOOK_CLIENT_ID/SECRET` (App ID / App Secret) | `/api/auth/callback/facebook` |
| LINE | developers.line.biz → Provider → สร้าง channel ประเภท **LINE Login** | `LINE_CLIENT_ID/SECRET` (Channel ID / Secret) | `/api/auth/callback/line` |

- ปุ่มของ provider ที่ยังไม่ตั้ง key จะเป็นสีจางและมีป้าย "ยังไม่ตั้งค่า" (ไม่ทำให้แอปพัง)
- LINE จะส่งอีเมลมาก็ต่อเมื่อขอสิทธิ์ Email address ในหน้า channel และได้รับอนุมัติก่อน
- Facebook ต้องสลับแอปเป็นโหมด Live ก่อนผู้ใช้ทั่วไปจะล็อกอินได้

## Deploy บน Vercel

1. Push โปรเจ็คขึ้น GitHub → Vercel → **Add New Project** → เลือก repo (ตรวจพบ Next.js อัตโนมัติ)
2. ใส่ Environment Variables: `NEXTAUTH_SECRET` (`openssl rand -base64 32`), `NEXTAUTH_URL` (เช่น `https://thaiprompt.vercel.app`) และ key ของแต่ละ provider
3. ก่อนขึ้นใช้งานจริงตั้ง `ENABLE_DEMO_LOGIN=false`
4. เพิ่ม callback URL ของโดเมน Vercel ในแต่ละ provider แล้ว Redeploy

## สรุปผลวิเคราะห์ UX/UI และสิ่งที่ปรับ

| ปัญหาในเดโมเดิม | สิ่งที่ปรับ |
|---|---|
| ไฟล์ HTML เดียว + `innerHTML` + state ทั่วทั้งแอป ขยายต่อยาก | แยกเป็น component/route ของ Next.js, state กลางใน `lib/store.tsx`, ข้อมูลจำลองใน `lib/data.ts` |
| ธีมน้ำเงินทั่วไป ไม่เชื่อมกับ AnimatedGradient | ธีม **Obsidian × Magenta** (พื้น `#050505`, หลัก `#FF66B8`, รอง `#3B9BFF`) + Hero ใช้ `AnimatedGradient` (mist), หน้า Login ใช้ vortex |
| Login จำลอง (กรอกอีเมล/รหัสผ่านที่ใส่ไว้ให้) | Google / Facebook / LINE คลิกเดียวด้วย NextAuth, จำ provider ล่าสุด, กล่องล็อกอินเด้งเฉพาะตอนที่จำเป็น (อ่าน/ค้น/คัดลอกยังไม่ต้องล็อกอิน) |
| ไม่มีรูปเลย การ์ดเป็นตัวอักษรล้วน | รูปปกประจำหมวด, แผ่นเลือกหมวดแบบมีรูป, อวาตาร์ผู้เขียน — อยู่ที่ `lib/images.ts` และมี fallback ถ้ารูปโหลดไม่ได้ |
| มีแต่ชื่อตัวอักษร ไม่มีโลโก้ | โลโก้ `public/logo.svg` + `components/logo.tsx` + favicon (`app/icon.svg`) |
| ไอคอนเป็น emoji ขนาด/สไตล์ไม่สม่ำเสมอ | ใช้ lucide-react ทั้งระบบ |
| มือถือใช้ rail แบบห่อบรรทัด | แถบเมนูล่าง (Bottom Nav) + ปุ่มสร้างโพสต์เด่น |
| ปุ่มคัดลอกไม่มี feedback ที่ตัวปุ่ม | เปลี่ยนเป็น ✓ "คัดลอกแล้ว" ชั่วคราว + toast |
| ไม่มีทางลัดค้นหา | ⌘/Ctrl+K โฟกัสช่องค้นหา, แสดงคำค้นยอดนิยมเมื่อช่องว่าง (ตรงกับที่ระบุในเอกสารวิจัย), คง Tab-to-tag |
| Animation ไม่รองรับผู้ที่ลดการเคลื่อนไหว | Hero หยุดเคลื่อนไหวเมื่อ `prefers-reduced-motion` |

## โครงสร้าง

```
app/            routes: / · /login · /post/[id] · /practice · /saved · /profile · /demo/animated-gradient
components/ui/  animated-gradient.tsx (ตามต้นฉบับ) · button.tsx · modal.tsx
components/     navbar, sidebar, hero, feed, post-card, social-buttons, auth-gate, ...
lib/            auth.ts (NextAuth) · store.tsx · data.ts (mock) · images.ts (รูปจำลอง)
```

## เปลี่ยนรูป / โลโก้ภายหลัง

- รูปทั้งหมด: แก้ที่ `lib/images.ts` (ใส่ URL หรือพาธใน `/public`)
- โลโก้: แทนที่ `public/logo.svg` และ `app/icon.svg` แล้วปรับ `components/logo.tsx`

## ขั้นต่อไป (ตามสถาปัตยกรรมในบทความ)

ตอนนี้ข้อมูลโพสต์/คะแนน/บุ๊กมาร์กเป็นข้อมูลจำลองที่เก็บใน `localStorage` ของเบราว์เซอร์ เมื่อพร้อมให้เชื่อม Express + PostgreSQL แล้วแทนที่ฟังก์ชันใน `lib/store.tsx` ด้วยการเรียก API (ใช้ `session.user.id` เป็นตัวระบุผู้ใช้)

> หมายเหตุ: ID รูป Unsplash ใน `lib/images.ts` เป็นรูปจำลองที่เลือกจากความจำ ผมตรวจจากแซนด์บ็อกซ์ไม่ได้ว่ารูปไหนยังอยู่ หากรูปใดไม่ขึ้น ระบบจะแสดงพื้นหลังไล่สีแทนโดยอัตโนมัติ
