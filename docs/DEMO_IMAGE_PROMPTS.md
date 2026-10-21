# Prompt สร้างภาพสำหรับข้อมูลทดสอบ (p23–p40)

ใช้คู่กับปุ่ม **สร้างข้อมูลทดสอบ** ในหน้า `/admin` (ดูวิธีทั้งหมดใน `docs/DEMO_DATA.md`)

## วิธีทำ
1. คัดลอก Prompt ของแต่ละข้อ (เฉพาะในกล่อง) ไปวางในเครื่องมือที่ระบุ — **ต้องใช้เครื่องมือตามแท็ก** เพราะหน้าเว็บจะแสดงว่ารูปนี้มาจาก AI ตัวไหน
2. เลือกรูปที่ชอบ 1 รูป บันทึกเป็นชื่อในคอลัมน์ **ไฟล์** (นามสกุลอะไรก็ได้ .png / .jpg / .webp ให้ตรงกับชนิดไฟล์จริง)
3. วางทั้งหมดที่ `public/images/posts/` → commit + push → รูปจะผูกกับโพสต์เองตอน build
4. ถ้าโควตาเครื่องมือหนึ่งหมด (เช่น ChatGPT ฟรี) ใช้ Gemini หรือ Copilot แทนได้ แล้วแจ้งผมให้เปลี่ยนแท็กของข้อนั้น

**ขนาดไฟล์:** แนวนอน 16:9 ไม่เกิน ~500 KB ต่อรูป (ถ้าใหญ่กว่านี้ส่งมาให้ผมแปลงเป็น .webp ได้) · รวม 18 รูปประมาณ 3–6 MB ไม่กระทบโควตา Vercel/Neon

| ไฟล์ | ชื่อโพสต์ | เจ้าของ (บัญชีจำลอง) | สร้างด้วย |
|---|---|---|---|
| `p23` | ภาพประกอบนิทานเด็ก ช้างน้อยในสระบัว | ฟ้าใส ภาพประกอบ (@demo_fahsai) | Gemini |
| `p24` | โปสการ์ดสีน้ำ ตลาดน้ำยามเช้า | ฟ้าใส ภาพประกอบ (@demo_fahsai) | Gemini |
| `p25` | ภาพประกอบบทความแบบ Flat ทำงานจากที่บ้าน | ฟ้าใส ภาพประกอบ (@demo_fahsai) | ChatGPT |
| `p26` | สติกเกอร์แมวส้ม 6 อารมณ์ในภาพเดียว | ฟ้าใส ภาพประกอบ (@demo_fahsai) | Gemini |
| `p27` | ภาพไอโซเมตริก ร้านกาแฟสองชั้นสุดอบอุ่น | ฟ้าใส ภาพประกอบ (@demo_fahsai) | Copilot |
| `p28` | ภาพอาหารไทยสไตล์นิตยสาร ข้าวซอยไก่ | ต้นกล้า โฟโต้ (@demo_tonkla) | Gemini |
| `p29` | ภาพสินค้าลอยตัว หูฟังไร้สายบนพื้นหลังพาสเทล | ต้นกล้า โฟโต้ (@demo_tonkla) | ChatGPT |
| `p30` | ภาพเครื่องดื่มเย็น ๆ ชาไทยเห็นหยดน้ำ | ต้นกล้า โฟโต้ (@demo_tonkla) | Gemini |
| `p31` | ภาพ Flat lay โต๊ะทำงานนักออกแบบ | ต้นกล้า โฟโต้ (@demo_tonkla) | Copilot |
| `p32` | โปสเตอร์งานดนตรีในสวน พร้อมพื้นที่ใส่ข้อความ | มิว ดีไซน์ (@demo_mew) | ChatGPT |
| `p33` | มาสคอตน่ารักสำหรับร้านขนมไทย | มิว ดีไซน์ (@demo_mew) | Gemini |
| `p34` | ลายไทยร่วมสมัยสำหรับบรรจุภัณฑ์ | มิว ดีไซน์ (@demo_mew) | ChatGPT |
| `p35` | ภาพปกคลิปทำอาหาร เว้นที่ใส่หัวข้อ | บอส คอนเทนต์ (@demo_boss) | Gemini |
| `p36` | แบนเนอร์ช่องไลฟ์เกม โทนนีออน | บอส คอนเทนต์ (@demo_boss) | ChatGPT |
| `p37` | ภาพโฆษณาโปรลดราคา 11.11 (ไม่มีโลโก้แบรนด์) | บอส คอนเทนต์ (@demo_boss) | Copilot |
| `p38` | ภาพประกอบบทเรียน วัฏจักรชีวิตผีเสื้อ | ครูแพร (@demo_kru_praew) | Gemini |
| `p39` | ภาพบรรยากาศเมืองโบราณสุโขทัยยามเย็น | ครูแพร (@demo_kru_praew) | ChatGPT |
| `p40` | ชุดไอคอน 3D สำหรับแอปการเงิน | นนท์ 3D (@demo_non3d) | Gemini |

---

## p23 · ภาพประกอบนิทานเด็ก ช้างน้อยในสระบัว
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: ฟ้าใส ภาพประกอบ

```
Children's picture book illustration of a baby elephant playing in a lotus pond in Thailand, soft watercolor and colored pencil texture, warm morning light, gentle pastel colors, friendly round shapes, small birds and dragonflies, lots of empty space at the top for a story title, wide 16:9 landscape, no text
```

## p24 · โปสการ์ดสีน้ำ ตลาดน้ำยามเช้า
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: ฟ้าใส ภาพประกอบ

```
Loose watercolor painting of a Thai floating market in the early morning, wooden boats filled with fruits and flowers, vendors wearing straw hats, soft mist on the canal, visible paper texture and gentle color bleeding, postcard composition, wide 16:9 landscape, no text
```

## p25 · ภาพประกอบบทความแบบ Flat ทำงานจากที่บ้าน
- เครื่องมือ: **ChatGPT — chatgpt.com (ฟรี, จำนวนรูปต่อวันจำกัด)**
- หมวด: รูปภาพ · เจ้าของ: ฟ้าใส ภาพประกอบ

```
Flat vector illustration for a blog header about working from home: a young Thai woman at a laptop on a small desk by the window, a cat sleeping on the chair, potted plants and a cup of coffee, limited palette of teal, coral and cream, clean shapes with no outlines, wide 16:9 landscape, no text
```

## p26 · สติกเกอร์แมวส้ม 6 อารมณ์ในภาพเดียว
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: ฟ้าใส ภาพประกอบ

```
A sticker sheet of a chubby orange cat character showing 6 different emotions (happy, sleepy, angry, love, crying, surprised), cute kawaii style, thick white sticker border around each pose, consistent character design, plain light background, arranged in a 3x2 grid, wide 16:9 landscape, no text
```

## p27 · ภาพไอโซเมตริก ร้านกาแฟสองชั้นสุดอบอุ่น
- เครื่องมือ: **Microsoft Copilot — copilot.microsoft.com (ฟรี)**
- หมวด: รูปภาพ · เจ้าของ: ฟ้าใส ภาพประกอบ

```
Isometric 3D illustration of a cozy two-story coffee shop seen from above, open front wall showing the barista counter, customers reading, plants on the balcony, warm evening lights, soft pastel colors, clean low-poly style on a plain background, wide 16:9 landscape, no text
```

## p28 · ภาพอาหารไทยสไตล์นิตยสาร ข้าวซอยไก่
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: ต้นกล้า โฟโต้

```
Editorial food photography of a bowl of Northern Thai khao soi with chicken, crispy noodles on top, lime and pickled mustard greens on the side, dark wooden table, soft side light from a window, shallow depth of field, steam rising, overhead 45-degree angle, wide 16:9 landscape, no text
```

## p29 · ภาพสินค้าลอยตัว หูฟังไร้สายบนพื้นหลังพาสเทล
- เครื่องมือ: **ChatGPT — chatgpt.com (ฟรี, จำนวนรูปต่อวันจำกัด)**
- หมวด: รูปภาพ · เจ้าของ: ต้นกล้า โฟโต้

```
Product photo of white wireless earbuds and their open charging case floating in mid-air, soft pastel lilac background, gentle shadow below, clean studio lighting, minimal composition, generic product with no logo or brand name, high detail, wide 16:9 landscape, no text
```

## p30 · ภาพเครื่องดื่มเย็น ๆ ชาไทยเห็นหยดน้ำ
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: ต้นกล้า โฟโต้

```
Commercial beverage photo of an iced Thai milk tea in a tall clear glass, visible condensation droplets, orange tea gradient with a milk swirl, ice cubes, a few star anise and tea leaves around the base, bright orange gradient background, crisp lighting, wide 16:9 landscape, no text
```

## p31 · ภาพ Flat lay โต๊ะทำงานนักออกแบบ
- เครื่องมือ: **Microsoft Copilot — copilot.microsoft.com (ฟรี)**
- หมวด: รูปภาพ · เจ้าของ: ต้นกล้า โฟโต้

```
Flat lay photo from directly above of a designer's desk: a sketchbook with pencil sketches, color swatches, a graphics tablet, a small succulent and a cup of latte, neatly arranged on a light oak surface, soft daylight, calm neutral colors, generic items with no logos, wide 16:9 landscape, no text
```

## p32 · โปสเตอร์งานดนตรีในสวน พร้อมพื้นที่ใส่ข้อความ
- เครื่องมือ: **ChatGPT — chatgpt.com (ฟรี, จำนวนรูปต่อวันจำกัด)**
- หมวด: รูปภาพ · เจ้าของ: มิว ดีไซน์

```
Event poster artwork for an evening music night in a garden: string lights hanging between trees, a small outdoor stage with an acoustic guitar, picnic blankets, warm dusk sky in orange and purple, retro screen-print texture, large empty area at the top for the event title, wide 16:9 landscape, no text
```

## p33 · มาสคอตน่ารักสำหรับร้านขนมไทย
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: มิว ดีไซน์

```
Cute mascot character for a Thai dessert shop: a smiling round coconut wearing a small pandan-leaf hat, simple flat vector style, two colors only (pandan green and cream) with a dark outline, shown in three poses (waving, holding a dessert, winking), plain white background, wide 16:9 landscape, no text
```

## p34 · ลายไทยร่วมสมัยสำหรับบรรจุภัณฑ์
- เครื่องมือ: **ChatGPT — chatgpt.com (ฟรี, จำนวนรูปต่อวันจำกัด)**
- หมวด: รูปภาพ · เจ้าของ: มิว ดีไซน์

```
Seamless repeating pattern inspired by traditional Thai motifs (lotus, kanok flame shapes and small elephants) redrawn in a modern minimal line style, gold lines on a deep indigo background, balanced spacing suitable for packaging and gift wrap, flat 2D, wide 16:9 landscape, no text
```

## p35 · ภาพปกคลิปทำอาหาร เว้นที่ใส่หัวข้อ
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: วิดีโอ/คอนเทนต์ · เจ้าของ: บอส คอนเทนต์

```
Bright YouTube thumbnail background for a quick Thai cooking video: a sizzling wok of pad kra pao with a fried egg on the right side, flames and steam, high contrast and saturated colors, dramatic lighting, the left half kept clean and slightly darker for a large headline, wide 16:9 landscape, no text
```

## p36 · แบนเนอร์ช่องไลฟ์เกม โทนนีออน
- เครื่องมือ: **ChatGPT — chatgpt.com (ฟรี, จำนวนรูปต่อวันจำกัด)**
- หมวด: วิดีโอ/คอนเทนต์ · เจ้าของ: บอส คอนเทนต์

```
Channel banner background for a gaming live stream: a futuristic neon city skyline at night, purple and cyan glowing lights, a subtle grid floor in synthwave style, light rain reflections, the center area kept simple for a channel name, original design with no game characters or logos, wide 16:9 landscape, no text
```

## p37 · ภาพโฆษณาโปรลดราคา 11.11 (ไม่มีโลโก้แบรนด์)
- เครื่องมือ: **Microsoft Copilot — copilot.microsoft.com (ฟรี)**
- หมวด: การตลาด · เจ้าของ: บอส คอนเทนต์

```
Festive online shopping sale banner artwork: 3D gift boxes, shopping bags and floating coupons bursting out of a smartphone, red and gold color scheme with confetti, glossy 3D render style, generic items with no brand logos, empty space on the left for the sale headline, wide 16:9 landscape, no text
```

## p38 · ภาพประกอบบทเรียน วัฏจักรชีวิตผีเสื้อ
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: ครูแพร

```
Educational illustration for primary school students showing the four stages of the butterfly life cycle (egg on a leaf, caterpillar, chrysalis, butterfly) arranged in a circle with curved arrows between them, friendly cartoon style, bright clear colors, white background, large and simple shapes, wide 16:9 landscape, no text
```

## p39 · ภาพบรรยากาศเมืองโบราณสุโขทัยยามเย็น
- เครื่องมือ: **ChatGPT — chatgpt.com (ฟรี, จำนวนรูปต่อวันจำกัด)**
- หมวด: รูปภาพ · เจ้าของ: ครูแพร

```
Digital painting of the ancient Sukhothai historical park at sunset: lotus-bud shaped chedi and a large seated Buddha statue reflected in a calm pond, golden light, a few visitors in modern clothes for scale, respectful and peaceful atmosphere, realistic painterly style, wide 16:9 landscape, no text
```

## p40 · ชุดไอคอน 3D สำหรับแอปการเงิน
- เครื่องมือ: **Gemini — gemini.google.com (ฟรี, พิมพ์ "สร้างภาพ..." หรือเลือกเครื่องมือสร้างรูป)**
- หมวด: รูปภาพ · เจ้าของ: นนท์ 3D

```
A set of 6 glossy 3D icons for a personal finance app (wallet, piggy bank, coins, credit card, rising chart, shield), soft clay render style, matching mint green and white color scheme, rounded shapes, consistent lighting from the top left, arranged in a neat row on a light background, wide 16:9 landscape, no text
```
