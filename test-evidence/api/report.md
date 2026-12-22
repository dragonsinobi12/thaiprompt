# ผลการทดสอบ API

- เป้าหมาย: http://localhost:3151
- เวลา: 23/12/2569 00:04:13
- ผล: **ผ่าน 58** · ไม่ผ่าน 0 · ข้าม 0 จาก 58 กรณี
- เวลาตอบสนอง: มัธยฐาน 10 ms · p95 37 ms

| รหัส | กลุ่ม | กรณีทดสอบ | คำขอ | HTTP | ms | ผล |
|---|---|---|---|---|---|---|
| SYS-01 | ระบบ | Health check: ฐานข้อมูลตอบสนอง | GET /api/health | 200 | 7 | ✅ ผ่าน |
| SYS-02 | ระบบ | Security headers ครบบนหน้าแรก | GET / | 200 | 37 | ✅ ผ่าน |
| READ-01 | อ่านข้อมูล | ฟีดหน้าแรก (ยอดนิยม) คืนโพสต์ไม่เกิน 12 รายการ | GET /api/posts?sort=popular&limit=12 | 200 | 61 | ✅ ผ่าน |
| READ-02 | อ่านข้อมูล | เรียงตามใหม่ล่าสุด | GET /api/posts?sort=new&limit=5 | 200 | 8 | ✅ ผ่าน |
| READ-03 | อ่านข้อมูล | เรียงตามคะแนน | GET /api/posts?sort=rating | 200 | 8 | ✅ ผ่าน |
| READ-04 | อ่านข้อมูล | ค้นหาภาษาไทย 'สรุป' | GET /api/posts?q=สรุป | 200 | 13 | ✅ ผ่าน |
| READ-05 | อ่านข้อมูล | กรองตามอาชีพ (ครู) | GET /api/posts?profession=teacher | 200 | 12 | ✅ ผ่าน |
| READ-06 | อ่านข้อมูล | แบ่งหน้า: หน้าที่ 2 ไม่ซ้ำหน้าแรก | GET /api/posts?cursor=… | 200 | 10 | ✅ ผ่าน |
| READ-07 | อ่านข้อมูล | รายละเอียดโพสต์ | GET /api/posts/p9 | 200 | 13 | ✅ ผ่าน |
| READ-08 | อ่านข้อมูล | โพสต์ที่ไม่มีอยู่ → 404 | GET /api/posts/not-exist-zz | 404 | 5 | ✅ ผ่าน |
| READ-09 | อ่านข้อมูล | ความคิดเห็นของโพสต์ | GET /api/posts/:id/comments | 200 | 10 | ✅ ผ่าน |
| READ-10 | อ่านข้อมูล | อันดับรายสัปดาห์และตลอดกาล | GET /api/leaderboard?period=week\|all | 200 | 6 | ✅ ผ่าน |
| READ-11 | อ่านข้อมูล | โปรไฟล์สาธารณะ @thaiprompt | GET /api/users/thaiprompt | 200 | 12 | ✅ ผ่าน |
| READ-12 | อ่านข้อมูล | โปรไฟล์ที่ไม่มีอยู่ → 404 | GET /api/users/nobody_… | 404 | 5 | ✅ ผ่าน |
| READ-13 | อ่านข้อมูล | รายการรางวัล | GET /api/rewards | 200 | 7 | ✅ ผ่าน |
| READ-14 | อ่านข้อมูล | ผู้เยี่ยมชม /api/me → null | GET /api/me (guest) | 200 | 7 | ✅ ผ่าน |
| VAL-01 | ตรวจข้อมูลเข้า | limit เกิน 30 → 400 | GET /api/posts?limit=500 | 400 | 4 | ✅ ผ่าน |
| VAL-02 | ตรวจข้อมูลเข้า | cursor ติดลบ → 400 | GET /api/posts?cursor=-5 | 400 | 7 | ✅ ผ่าน |
| VAL-03 | ตรวจข้อมูลเข้า | คำค้นแบบ SQL injection ไม่ทำให้ระบบผิดพลาด | GET /api/posts?q=' OR 1=1; DROP TABLE posts; -- | 200 | 12 | ✅ ผ่าน |
| VAL-04 | ตรวจข้อมูลเข้า | รูปที่ไม่มีอยู่ → 404 | GET /api/images/nope… | 404 | 13 | ✅ ผ่าน |
| SEC-01 | ความปลอดภัย | CSRF: POST ไม่มี Origin → 403 | POST /api/posts (ไม่มี Origin) | 403 | 10 | ✅ ผ่าน |
| SEC-02 | ความปลอดภัย | CSRF: POST จากเว็บอื่น → 403 | POST /api/posts/p1/rate (Origin: evil.example) | 403 | 9 | ✅ ผ่าน |
| SEC-03 | ความปลอดภัย | ยังไม่ล็อกอินสร้างโพสต์ → 401 | POST /api/posts (guest) | 401 | 4 | ✅ ผ่าน |
| SEC-04 | ความปลอดภัย | ยังไม่ล็อกอินให้ดาว → 401 | POST /api/posts/p1/rate (guest) | 401 | 5 | ✅ ผ่าน |
| SEC-05 | ความปลอดภัย | ยังไม่ล็อกอินอัปโหลดรูป → 401 | POST /api/upload (guest) | 401 | 8 | ✅ ผ่าน |
| SEC-06 | ความปลอดภัย | ยังไม่ล็อกอินเข้า API ผู้ดูแล → 401 | GET /api/admin/queue (guest) | 401 | 6 | ✅ ผ่าน |
| SEC-07 | ความปลอดภัย | เรียกงาน Cron โดยไม่มีรหัส → 401 | GET /api/cron/maintenance (รหัสผิด) | 401 | 8 | ✅ ผ่าน |
| SEC-08 | ความปลอดภัย | Bootstrap ผู้ดูแลโดยไม่ล็อกอิน → 401 | POST /api/admin/bootstrap (guest) | 401 | 11 | ✅ ผ่าน |
| USR-01 | ผู้ใช้ | ล็อกอิน (Demo) แล้วได้เซสชัน และต้องยอมรับเงื่อนไขก่อน | POST /api/auth/callback/demo → GET /api/me | 200 | 8 | ✅ ผ่าน |
| USR-02 | ผู้ใช้ | ยังไม่ยอมรับเงื่อนไข สร้างโพสต์ไม่ได้ → 403 | POST /api/posts (ยังไม่ยอมรับเงื่อนไข) | 403 | 5 | ✅ ผ่าน |
| USR-03 | ผู้ใช้ | ยอมรับเงื่อนไขและตั้งอาชีพ | PATCH /api/me {acceptTerms:true} | 200 | 17 | ✅ ผ่าน |
| USR-04 | ผู้ใช้ | สร้างโพสต์ปกติ → เผยแพร่ทันที | POST /api/posts | 201 | 37 | ✅ ผ่าน |
| USR-05 | ผู้ใช้ | ส่งโพสต์ซ้ำ → คืนโพสต์เดิม ไม่สร้างใหม่ | POST /api/posts (ซ้ำ) | 201 | 11 | ✅ ผ่าน |
| USR-06 | ผู้ใช้ | โพสต์มีเบอร์โทร (PII) → รอผู้ดูแลตรวจ | POST /api/posts (มีเบอร์โทร) | 201 | 15 | ✅ ผ่าน |
| USR-07 | ผู้ใช้ | โพสต์โฆษณาพนัน → บล็อก 422 ไม่บันทึก | POST /api/posts (โฆษณาพนัน) | 422 | 11 | ✅ ผ่าน |
| USR-08 | ผู้ใช้ | ชื่อโพสต์สั้นเกิน → 400 พร้อมระบุช่อง | POST /api/posts {title:'ก'} | 400 | 9 | ✅ ผ่าน |
| RL-01 | จำกัดอัตรา | โพสต์เกิน 5 ครั้งใน 10 นาที → 429 | POST /api/posts (ครั้งที่ 6) | 429 | 8 | ✅ ผ่าน |
| USR-09 | ผู้ใช้ | body ใหญ่เกิน 64 KB → 413 | PATCH /api/me (70 KB) | 413 | 13 | ✅ ผ่าน |
| USR-10 | ผู้ใช้ | JSON ผิดรูปแบบ → 400 | PATCH /api/me '{not json' | 400 | 10 | ✅ ผ่าน |
| USR-11 | ผู้ใช้ | ให้ 5 ดาวโพสต์ของคนอื่น | POST /api/posts/p1/rate {stars:5} | 200 | 15 | ✅ ผ่าน |
| USR-12 | ผู้ใช้ | ดาวนอกช่วง 1–5 → 400 | POST /api/posts/p1/rate {stars:9} | 400 | 7 | ✅ ผ่าน |
| USR-13 | ผู้ใช้ | ให้ดาวโพสต์ตัวเองไม่ได้ → 400 | POST /api/posts/:myPost/rate | 400 | 11 | ✅ ผ่าน |
| USR-14 | ผู้ใช้ | บันทึก/ยกเลิกบันทึก (toggle) | POST /api/posts/p1/bookmark ×2 | 200 | 14 | ✅ ผ่าน |
| USR-15 | ผู้ใช้ | คัดลอกซ้ำในวันเดียวนับครั้งเดียว | POST /api/posts/p2/copy ×2 | 200 | 10 | ✅ ผ่าน |
| USR-16 | ผู้ใช้ | แสดงความคิดเห็น | POST /api/posts/p1/comments | 201 | 19 | ✅ ผ่าน |
| USR-17 | ผู้ใช้ | ความคิดเห็นมีเลขบัตรประชาชน → ซ่อนรอตรวจ | POST /api/posts/p1/comments (มีเลขบัตร) | 201 | 9 | ✅ ผ่าน |
| USR-18 | ผู้ใช้ | รายงานโพสต์ | POST /api/posts/p3/report | 200 | 14 | ✅ ผ่าน |
| USR-19 | ผู้ใช้ | ติดตามผู้ใช้ | POST /api/users/thaiprompt/follow | 200 | 16 | ✅ ผ่าน |
| USR-20 | ผู้ใช้ | โหมดฝึก: ตรวจคะแนนที่เซิร์ฟเวอร์ | POST /api/practice | 200 | 16 | ✅ ผ่าน |
| USR-21 | ผู้ใช้ | อัปโหลดรูป PNG จริง | POST /api/upload (PNG 1×1) | 201 | 7 | ✅ ผ่าน |
| USR-22 | ผู้ใช้ | อัปโหลดไฟล์ปลอมนามสกุลรูป → 400 | POST /api/upload (SVG ปลอม) | 400 | 6 | ✅ ผ่าน |
| USR-23 | ผู้ใช้ | ผู้ใช้ทั่วไปเข้า API ผู้ดูแล → 403 | GET /api/admin/queue (user) | 403 | 4 | ✅ ผ่าน |
| USR-24 | ผู้ใช้ | รายงานข้อผิดพลาดจากเบราว์เซอร์ | POST /api/client-errors | 202 | 9 | ✅ ผ่าน |
| ADM-01 | ผู้ดูแล | คิวตรวจมีโพสต์ที่ติด PII | GET /api/admin/queue (admin) | 200 | 18 | ✅ ผ่าน |
| ADM-02 | ผู้ดูแล | อนุมัติโพสต์ → เผยแพร่ | POST /api/admin/posts/:id {approve} | 200 | 18 | ✅ ผ่าน |
| ADM-03 | ผู้ดูแล | ระบบแจ้งเตือนข้อผิดพลาดเห็นรายการจาก USR-24 | GET /api/admin/errors | 200 | 12 | ✅ ผ่าน |
| ADM-04 | ผู้ดูแล | รันงานบำรุงรักษาเอง | POST /api/admin/maintenance | 200 | 13 | ✅ ผ่าน |
| ADM-05 | ผู้ดูแล | Vercel Cron พร้อมรหัสถูกต้อง | GET /api/cron/maintenance (รหัสถูก) | 200 | 11 | ✅ ผ่าน |

## รายละเอียดการตรวจแต่ละกรณี

**SYS-01 Health check: ฐานข้อมูลตอบสนอง** — `GET /api/health`
- ✅ HTTP 200
- ✅ ok = true, db = up
- ✅ ไม่ถูกแคช (no-store)

```
{"ok":true,"db":"up","ms":1}
```

**SYS-02 Security headers ครบบนหน้าแรก** — `GET /`
- ✅ HTTP 200
- ✅ Content-Security-Policy มี frame-ancestors 'none'
- ✅ X-Frame-Options = DENY
- ✅ X-Content-Type-Options = nosniff
- ✅ Referrer-Policy ตั้งค่าแล้ว
- ✅ Permissions-Policy ปิดกล้อง/ไมค์

```
content-security-policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style
x-frame-options: DENY
x-content-type-options: nosniff
referrer-policy: str…
```

**READ-01 ฟีดหน้าแรก (ยอดนิยม) คืนโพสต์ไม่เกิน 12 รายการ** — `GET /api/posts?sort=popular&limit=12`
- ✅ HTTP 200
- ✅ items เป็น array 1–12 รายการ
- ✅ ทุกโพสต์มีสถานะเผยแพร่ (ไม่หลุดโพสต์รอตรวจ)

```
{"items":[{"id":"p9","type":"prompt","title":"ติวเตอร์ถามกลับ ช่วยทบทวนก่อนสอบ","body":"คุณคือติวเตอร์ที่ใช้วิธีถาม-ตอบแบบโสเครตีส\n\nฉันกำลังทบทวนวิชา [ชื่อวิช…
```

**READ-02 เรียงตามใหม่ล่าสุด** — `GET /api/posts?sort=new&limit=5`
- ✅ HTTP 200
- ✅ ได้ไม่เกิน 5 รายการ

```
{"items":[{"id":"a2","type":"ai","title":"รวมวิธีเขียน Prompt ให้ AI ถามกลับก่อนตอบ","body":"เมื่องานมีรายละเอียดที่ AI เดาไม่ได้ การให้ AI ถามกลับก่อนช่วยลดการ…
```

**READ-03 เรียงตามคะแนน** — `GET /api/posts?sort=rating`
- ✅ HTTP 200

```
{"items":[{"id":"p9","type":"prompt","title":"ติวเตอร์ถามกลับ ช่วยทบทวนก่อนสอบ","body":"คุณคือติวเตอร์ที่ใช้วิธีถาม-ตอบแบบโสเครตีส\n\nฉันกำลังทบทวนวิชา [ชื่อวิช…
```

**READ-04 ค้นหาภาษาไทย 'สรุป'** — `GET /api/posts?q=สรุป`
- ✅ HTTP 200
- ✅ พบผลลัพธ์อย่างน้อย 1 รายการ

```
{"items":[{"id":"p9","type":"prompt","title":"ติวเตอร์ถามกลับ ช่วยทบทวนก่อนสอบ","body":"คุณคือติวเตอร์ที่ใช้วิธีถาม-ตอบแบบโสเครตีส\n\nฉันกำลังทบทวนวิชา [ชื่อวิช…
```

**READ-05 กรองตามอาชีพ (ครู)** — `GET /api/posts?profession=teacher`
- ✅ HTTP 200

```
{"items":[{"id":"p8","type":"prompt","title":"สร้างข้อสอบปรนัยพร้อมเฉลยและเหตุผล","body":"คุณคือผู้ออกข้อสอบที่ยึดหลัก Bloom's Taxonomy\n\nจากเนื้อหาด้านล่าง ช่…
```

**READ-06 แบ่งหน้า: หน้าที่ 2 ไม่ซ้ำหน้าแรก** — `GET /api/posts?cursor=…`
- ✅ HTTP 200
- ✅ ไม่มีโพสต์ซ้ำระหว่างหน้า

```
{"items":[{"id":"k3","type":"extension","title":"Skill Excel — ให้ Claude สร้างและจัดการตาราง .xlsx","body":"Skill ทางการของ Claude สำหรับสร้างและจัดการไฟล์ Exc…
```

**READ-07 รายละเอียดโพสต์** — `GET /api/posts/p9`
- ✅ HTTP 200
- ✅ id ตรงกัน

```
{"id":"p9","type":"prompt","title":"ติวเตอร์ถามกลับ ช่วยทบทวนก่อนสอบ","body":"คุณคือติวเตอร์ที่ใช้วิธีถาม-ตอบแบบโสเครตีส\n\nฉันกำลังทบทวนวิชา [ชื่อวิชา] เรื่อง …
```

**READ-08 โพสต์ที่ไม่มีอยู่ → 404** — `GET /api/posts/not-exist-zz`
- ✅ HTTP 404
- ✅ ข้อความภาษาไทย

```
{"error":"not_found","message":"ไม่พบโพสต์"}
```

**READ-09 ความคิดเห็นของโพสต์** — `GET /api/posts/:id/comments`
- ✅ HTTP 200
- ✅ เป็น array

```
[]
```

**READ-10 อันดับรายสัปดาห์และตลอดกาล** — `GET /api/leaderboard?period=week|all`
- ✅ HTTP 200
- ✅ HTTP 200
- ✅ ไม่มีบัญชีระบบในอันดับ

```
[]
```

**READ-11 โปรไฟล์สาธารณะ @thaiprompt** — `GET /api/users/thaiprompt`
- ✅ HTTP 200
- ✅ handle ถูกต้อง

```
{"id":"4b13f25c-496a-422d-8706-d39f9ae2ee48","name":"ทีม ThaiPrompt","handle":"thaiprompt","image":null,"bio":"บัญชีทางการ รวม Prompt คัดสรรและเทคนิคประจำสัปดาห…
```

**READ-12 โปรไฟล์ที่ไม่มีอยู่ → 404** — `GET /api/users/nobody_…`
- ✅ HTTP 404

```
{"error":"not_found","message":"ไม่พบผู้ใช้"}
```

**READ-13 รายการรางวัล** — `GET /api/rewards`
- ✅ HTTP 200

```
[{"id":"frame-sprout","title":"กรอบโปรไฟล์ 'ต้นกล้า'","description":"กรอบรูปโปรไฟล์สีเขียวสำหรับสมาชิกที่เริ่มแบ่งปัน","kind":"perk","icon":"sprout","minLevel":…
```

**READ-14 ผู้เยี่ยมชม /api/me → null** — `GET /api/me (guest)`
- ✅ HTTP 200
- ✅ คืนค่า null

```
null
```

**VAL-01 limit เกิน 30 → 400** — `GET /api/posts?limit=500`
- ✅ HTTP 400
- ✅ error = invalid

```
{"error":"invalid","message":"Number must be less than or equal to 30","field":"limit"}
```

**VAL-02 cursor ติดลบ → 400** — `GET /api/posts?cursor=-5`
- ✅ HTTP 400

```
{"error":"invalid","message":"Number must be greater than or equal to 0","field":"cursor"}
```

**VAL-03 คำค้นแบบ SQL injection ไม่ทำให้ระบบผิดพลาด** — `GET /api/posts?q=' OR 1=1; DROP TABLE posts; --`
- ✅ HTTP 200
- ✅ ไม่พบผลลัพธ์ปลอม (ใช้ parameterized query)

```
{"items":[],"nextCursor":null}
```

**VAL-04 รูปที่ไม่มีอยู่ → 404** — `GET /api/images/nope…`
- ✅ HTTP 404

```
not found
```

**SEC-01 CSRF: POST ไม่มี Origin → 403** — `POST /api/posts (ไม่มี Origin)`
- ✅ HTTP 403

```
{"error":"forbidden","message":"คำขอไม่ถูกต้อง (origin)"}
```

**SEC-02 CSRF: POST จากเว็บอื่น → 403** — `POST /api/posts/p1/rate (Origin: evil.example)`
- ✅ HTTP 403

```
{"error":"forbidden","message":"คำขอไม่ถูกต้อง (origin)"}
```

**SEC-03 ยังไม่ล็อกอินสร้างโพสต์ → 401** — `POST /api/posts (guest)`
- ✅ HTTP 401
- ✅ error = unauthorized

```
{"error":"unauthorized","message":"กรุณาเข้าสู่ระบบก่อน"}
```

**SEC-04 ยังไม่ล็อกอินให้ดาว → 401** — `POST /api/posts/p1/rate (guest)`
- ✅ HTTP 401

```
{"error":"unauthorized","message":"กรุณาเข้าสู่ระบบก่อน"}
```

**SEC-05 ยังไม่ล็อกอินอัปโหลดรูป → 401** — `POST /api/upload (guest)`
- ✅ HTTP 401

```
{"error":"unauthorized","message":"กรุณาเข้าสู่ระบบก่อน"}
```

**SEC-06 ยังไม่ล็อกอินเข้า API ผู้ดูแล → 401** — `GET /api/admin/queue (guest)`
- ✅ HTTP 401

```
{"error":"unauthorized","message":"กรุณาเข้าสู่ระบบก่อน"}
```

**SEC-07 เรียกงาน Cron โดยไม่มีรหัส → 401** — `GET /api/cron/maintenance (รหัสผิด)`
- ✅ HTTP 401

```
{"error":"unauthorized"}
```

**SEC-08 Bootstrap ผู้ดูแลโดยไม่ล็อกอิน → 401** — `POST /api/admin/bootstrap (guest)`
- ✅ HTTP 401

```
{"error":"unauthorized","message":"กรุณาเข้าสู่ระบบก่อน"}
```

**USR-01 ล็อกอิน (Demo) แล้วได้เซสชัน และต้องยอมรับเงื่อนไขก่อน** — `POST /api/auth/callback/demo → GET /api/me`
- ✅ HTTP 200
- ✅ ได้ข้อมูลผู้ใช้ (มี id และ handle)
- ✅ termsAccepted = false (ต้องยอมรับเงื่อนไขก่อน)
- ✅ ไม่มีอีเมลในข้อมูลผู้ใช้

```
{"id":"a2ee5701-61a9-4580-a456-4b8c28f44d63","name":"apitest-052815","handle":"u8tn46yw","image":null,"bio":null,"profession":null,"provider":"demo","frame":nul…
```

**USR-02 ยังไม่ยอมรับเงื่อนไข สร้างโพสต์ไม่ได้ → 403** — `POST /api/posts (ยังไม่ยอมรับเงื่อนไข)`
- ✅ HTTP 403
- ✅ error = terms_required

```
{"error":"terms_required","message":"กรุณายอมรับเงื่อนไขการใช้บริการก่อนใช้งานส่วนนี้"}
```

**USR-03 ยอมรับเงื่อนไขและตั้งอาชีพ** — `PATCH /api/me {acceptTerms:true}`
- ✅ HTTP 200

```
{"id":"a2ee5701-61a9-4580-a456-4b8c28f44d63","name":"apitest-052815","handle":"u8tn46yw","image":null,"bio":null,"profession":"office","provider":"demo","frame"…
```

**USR-04 สร้างโพสต์ปกติ → เผยแพร่ทันที** — `POST /api/posts`
- ✅ HTTP 201
- ✅ status = published
- ✅ ผลคัดกรอง = allow

```
{"id":"f9usgrm92r","status":"published","moderation":{"decision":"allow","reasons":[],"ai":null,"checkedAt":"2026-12-22T17:04:13.355Z"}}
```

**USR-05 ส่งโพสต์ซ้ำ → คืนโพสต์เดิม ไม่สร้างใหม่** — `POST /api/posts (ซ้ำ)`
- ✅ HTTP 201
- ✅ duplicate = true
- ✅ id เดิม

```
{"id":"f9usgrm92r","status":"published","moderation":{"ai":null,"reasons":[],"decision":"allow","checkedAt":"2026-12-22T17:04:13.355Z"},"duplicate":true}
```

**USR-06 โพสต์มีเบอร์โทร (PII) → รอผู้ดูแลตรวจ** — `POST /api/posts (มีเบอร์โทร)`
- ✅ HTTP 201
- ✅ status = pending
- ✅ เหตุผลคือ pii

```
{"id":"gf8hui2xgy","status":"pending","moderation":{"decision":"review","reasons":[{"source":"rule","code":"pii","label":"ข้อมูลส่วนบุคคล: เบอร์โทรศัพท์","sever…
```

**USR-07 โพสต์โฆษณาพนัน → บล็อก 422 ไม่บันทึก** — `POST /api/posts (โฆษณาพนัน)`
- ✅ HTTP 422
- ✅ error = blocked
- ✅ แจ้งเหตุผลภาษาไทย

```
{"error":"blocked","message":"โพสต์นี้ไม่ผ่านการคัดกรองเนื้อหา: การพนันออนไลน์","moderation":{"decision":"block","reasons":[{"source":"rule","code":"gambling","…
```

**USR-08 ชื่อโพสต์สั้นเกิน → 400 พร้อมระบุช่อง** — `POST /api/posts {title:'ก'}`
- ✅ HTTP 400
- ✅ field = title

```
{"error":"invalid","message":"ชื่อโพสต์สั้นเกินไป (อย่างน้อย 4 ตัวอักษร)","field":"title"}
```

**RL-01 โพสต์เกิน 5 ครั้งใน 10 นาที → 429** — `POST /api/posts (ครั้งที่ 6)`
- ✅ HTTP 429
- ✅ error = rate_limited

```
{"error":"rate_limited","message":"โพสต์ได้ไม่เกิน 5 โพสต์ใน 10 นาที","retryAfter":600}
```

**USR-09 body ใหญ่เกิน 64 KB → 413** — `PATCH /api/me (70 KB)`
- ✅ HTTP 413

```
{"error":"too_large","message":"ข้อมูลมีขนาดใหญ่เกินไป"}
```

**USR-10 JSON ผิดรูปแบบ → 400** — `PATCH /api/me '{not json'`
- ✅ HTTP 400

```
{"error":"bad_request","message":"รูปแบบข้อมูลไม่ถูกต้อง"}
```

**USR-11 ให้ 5 ดาวโพสต์ของคนอื่น** — `POST /api/posts/p1/rate {stars:5}`
- ✅ HTTP 200
- ✅ myRating = 5

```
{"rating":5,"votes":1,"myRating":5}
```

**USR-12 ดาวนอกช่วง 1–5 → 400** — `POST /api/posts/p1/rate {stars:9}`
- ✅ HTTP 400

```
{"error":"invalid","message":"Number must be less than or equal to 5","field":"stars"}
```

**USR-13 ให้ดาวโพสต์ตัวเองไม่ได้ → 400** — `POST /api/posts/:myPost/rate`
- ✅ HTTP 400

```
{"error":"bad_request","message":"ให้คะแนนโพสต์ของตัวเองไม่ได้"}
```

**USR-14 บันทึก/ยกเลิกบันทึก (toggle)** — `POST /api/posts/p1/bookmark ×2`
- ✅ HTTP 200
- ✅ ครั้งแรก bookmarked = true
- ✅ ครั้งที่สอง bookmarked = false

```
{"bookmarked":false}
```

**USR-15 คัดลอกซ้ำในวันเดียวนับครั้งเดียว** — `POST /api/posts/p2/copy ×2`
- ✅ HTTP 200
- ✅ ครั้งแรก counted = true
- ✅ ครั้งที่สอง counted = false

```
{"counted":false,"copies":1}
```

**USR-16 แสดงความคิดเห็น** — `POST /api/posts/p1/comments`
- ✅ HTTP 201

```
{"id":"91a53e40-1459-42a6-bad9-a464efb6a5ca","status":"published"}
```

**USR-17 ความคิดเห็นมีเลขบัตรประชาชน → ซ่อนรอตรวจ** — `POST /api/posts/p1/comments (มีเลขบัตร)`
- ✅ HTTP 201
- ✅ status = pending

```
{"id":"3c8f5c9a-dae3-4907-bbe2-52020f231971","status":"pending"}
```

**USR-18 รายงานโพสต์** — `POST /api/posts/p3/report`
- ✅ HTTP 200/201

```
{"created":true}
```

**USR-19 ติดตามผู้ใช้** — `POST /api/users/thaiprompt/follow`
- ✅ HTTP 200
- ✅ following = true

```
{"following":true}
```

**USR-20 โหมดฝึก: ตรวจคะแนนที่เซิร์ฟเวอร์** — `POST /api/practice`
- ✅ HTTP 200
- ✅ มีคะแนน score/total

```
{"score":4,"total":4,"passed":true,"xp":10}
```

**USR-21 อัปโหลดรูป PNG จริง** — `POST /api/upload (PNG 1×1)`
- ✅ HTTP 201
- ✅ ได้ id และ url

```
{"id":"bbuitcdqahtiqpwm","url":"/api/images/bbuitcdqahtiqpwm","review":false}
```

**USR-22 อัปโหลดไฟล์ปลอมนามสกุลรูป → 400** — `POST /api/upload (SVG ปลอม)`
- ✅ HTTP 400

```
{"error":"bad_request","message":"รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP"}
```

**USR-23 ผู้ใช้ทั่วไปเข้า API ผู้ดูแล → 403** — `GET /api/admin/queue (user)`
- ✅ HTTP 403

```
{"error":"forbidden","message":"เฉพาะผู้ดูแลระบบ"}
```

**USR-24 รายงานข้อผิดพลาดจากเบราว์เซอร์** — `POST /api/client-errors`
- ✅ HTTP 202
- ✅ ok = true

```
{"ok":true}
```

**ADM-01 คิวตรวจมีโพสต์ที่ติด PII** — `GET /api/admin/queue (admin)`
- ✅ HTTP 200
- ✅ พบโพสต์ของ USR-06

```
pending: 1
```

**ADM-02 อนุมัติโพสต์ → เผยแพร่** — `POST /api/admin/posts/:id {approve}`
- ✅ HTTP 200
- ✅ ผู้เยี่ยมชมเห็นโพสต์แล้ว

```
{"ok":true}
```

**ADM-03 ระบบแจ้งเตือนข้อผิดพลาดเห็นรายการจาก USR-24** — `GET /api/admin/errors`
- ✅ HTTP 200
- ✅ พบข้อผิดพลาดที่ส่งมา

```
items: 1, open: 1
```

**ADM-04 รันงานบำรุงรักษาเอง** — `POST /api/admin/maintenance`
- ✅ HTTP 200
- ✅ มีผลสรุปจำนวนแถวที่ล้าง

```
{"ok":true,"rateLimitsDeleted":0,"orphanUploadsDeleted":0,"blobFilesDeleted":0,"errorEventsPruned":0,"ms":3}
```

**ADM-05 Vercel Cron พร้อมรหัสถูกต้อง** — `GET /api/cron/maintenance (รหัสถูก)`
- ✅ HTTP 200
- ✅ ok = true

```
{"ok":true,"rateLimitsDeleted":0,"orphanUploadsDeleted":0,"blobFilesDeleted":0,"errorEventsPruned":0,"ms":3}
```
