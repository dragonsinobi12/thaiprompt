/**
 * ข้อมูลจำลองสำหรับทดสอบระบบ (ผู้ดูแลกด "สร้างข้อมูลทดสอบ" ในหน้า /admin)
 * - ผู้ใช้ทุกคนในไฟล์นี้เป็นบัญชีจำลอง (provider = "seed") มีป้าย "บัญชีจำลอง" บนหน้าเว็บ และลบทิ้งได้ในคลิกเดียว
 * - โพสต์ p23–p40 เป็น Prompt สร้างภาพ — รูปผลลัพธ์วางที่ public/images/posts/<id>.webp|.png|.jpg
 *   (รายการ Prompt สำหรับสร้างรูป: docs/DEMO_IMAGE_PROMPTS.md)
 */

export const DEMO_PROVIDER = "seed";
export const DEMO_BIO_NOTE = "🧪 บัญชีจำลองสำหรับทดสอบระบบ — ไม่ใช่ผู้ใช้จริง";

export interface DemoCreator {
  key: string;
  name: string;
  handle: string;
  bio: string;
  profession: string;
  xp: number;
  frame?: string;
}

/** เจ้าของโพสต์จำลอง (หน้าโปรไฟล์จะมีผลงานหลายชิ้น) */
export const DEMO_CREATORS: DemoCreator[] = [
  { key: "fahsai", name: "ฟ้าใส ภาพประกอบ", handle: "demo_fahsai", bio: "วาดภาพประกอบด้วย AI · นิทาน สีน้ำ สติกเกอร์", profession: "designer", xp: 2600, frame: "frame-sprout" },
  { key: "tonkla", name: "ต้นกล้า โฟโต้", handle: "demo_tonkla", bio: "ภาพสินค้าและอาหารสำหรับร้านออนไลน์", profession: "photographer", xp: 1450 },
  { key: "mew", name: "มิว ดีไซน์", handle: "demo_mew", bio: "โปสเตอร์ โลโก้ ลวดลายบรรจุภัณฑ์", profession: "designer", xp: 980 },
  { key: "boss", name: "บอส คอนเทนต์", handle: "demo_boss", bio: "ปกคลิป แบนเนอร์ และภาพโฆษณา", profession: "creator", xp: 640 },
  { key: "praew", name: "ครูแพร", handle: "demo_kru_praew", bio: "ภาพประกอบบทเรียนสำหรับเด็กประถม", profession: "teacher", xp: 320 },
  { key: "non", name: "นนท์ 3D", handle: "demo_non3d", bio: "ไอคอนและภาพ 3D สำหรับแอป", profession: "developer", xp: 150 },
];

/** ผู้ใช้จำลองที่ให้ดาว บันทึก คอมเมนต์ คัดลอก และติดตาม */
export const DEMO_AUDIENCE: { name: string; profession: string }[] = [
  { name: "แนน", profession: "student" }, { name: "โอ๊ต", profession: "developer" }, { name: "ปุ้ย", profession: "marketer" },
  { name: "เจ", profession: "seller" }, { name: "มายด์", profession: "creator" }, { name: "ต้า", profession: "office" },
  { name: "ฝน", profession: "teacher" }, { name: "กัน", profession: "student" }, { name: "พลอย", profession: "designer" },
  { name: "บีม", profession: "photographer" }, { name: "ข้าวหอม", profession: "writer" }, { name: "ภูมิ", profession: "founder" },
  { name: "อิง", profession: "hr" }, { name: "ตาล", profession: "finance" }, { name: "ไอซ์", profession: "student" },
  { name: "นุ่น", profession: "health" }, { name: "เอิร์ธ", profession: "researcher" }, { name: "จูน", profession: "marketer" },
  { name: "ปั้น", profession: "creator" }, { name: "เฟิร์น", profession: "office" }, { name: "ก้อง", profession: "developer" },
  { name: "มุก", profession: "seller" }, { name: "ต่อ", profession: "teacher" }, { name: "ใบเตย", profession: "designer" },
];

export interface DemoPost {
  id: string;
  creator: string;
  title: string;
  category: string;
  aiTag: string;
  professions: string[];
  body: string;
}

const tip = (s: string) => `\n\nเคล็ดลับ: ${s}`;

/** Prompt สร้างภาพ 18 โพสต์ — ข้อความ Prompt เป็นภาษาอังกฤษ (ให้ผลดีกับเครื่องมือสร้างภาพ) พร้อมเคล็ดลับภาษาไทย */
export const DEMO_POSTS: DemoPost[] = [
  {
    id: "p23", creator: "fahsai", title: "ภาพประกอบนิทานเด็ก ช้างน้อยในสระบัว", category: "รูปภาพ", aiTag: "Gemini", professions: ["designer", "teacher", "writer"],
    body: `Children's picture book illustration of a baby elephant playing in a lotus pond in Thailand, soft watercolor and colored pencil texture, warm morning light, gentle pastel colors, friendly round shapes, small birds and dragonflies, lots of empty space at the top for a story title, wide 16:9 landscape, no text` + tip("เปลี่ยนสัตว์และฉากได้ตามเรื่องที่เล่า และระบุว่า \"no text\" เพื่อไม่ให้ AI ใส่ตัวอักษรมั่ว ๆ ลงในภาพ"),
  },
  {
    id: "p24", creator: "fahsai", title: "โปสการ์ดสีน้ำ ตลาดน้ำยามเช้า", category: "รูปภาพ", aiTag: "Gemini", professions: ["designer", "creator"],
    body: `Loose watercolor painting of a Thai floating market in the early morning, wooden boats filled with fruits and flowers, vendors wearing straw hats, soft mist on the canal, visible paper texture and gentle color bleeding, postcard composition, wide 16:9 landscape, no text` + tip("คำว่า \"loose watercolor\" กับ \"color bleeding\" ช่วยให้ภาพดูเป็นสีน้ำจริง ไม่เรียบเหมือนภาพดิจิทัล"),
  },
  {
    id: "p25", creator: "fahsai", title: "ภาพประกอบบทความแบบ Flat ทำงานจากที่บ้าน", category: "รูปภาพ", aiTag: "ChatGPT", professions: ["designer", "writer", "office"],
    body: `Flat vector illustration for a blog header about working from home: a young Thai woman at a laptop on a small desk by the window, a cat sleeping on the chair, potted plants and a cup of coffee, limited palette of teal, coral and cream, clean shapes with no outlines, wide 16:9 landscape, no text` + tip("กำหนดชุดสี 2-3 สีเสมอ ภาพประกอบทุกบทความในเว็บจะได้ดูเป็นชุดเดียวกัน"),
  },
  {
    id: "p26", creator: "fahsai", title: "สติกเกอร์แมวส้ม 6 อารมณ์ในภาพเดียว", category: "รูปภาพ", aiTag: "Gemini", professions: ["designer", "creator", "seller"],
    body: `A sticker sheet of a chubby orange cat character showing 6 different emotions (happy, sleepy, angry, love, crying, surprised), cute kawaii style, thick white sticker border around each pose, consistent character design, plain light background, arranged in a 3x2 grid, wide 16:9 landscape, no text` + tip("ให้ AI วาดทุกท่าในภาพเดียว ตัวละครจะหน้าตาเหมือนกันทุกท่ามากกว่าการสั่งทีละรูป"),
  },
  {
    id: "p27", creator: "fahsai", title: "ภาพไอโซเมตริก ร้านกาแฟสองชั้นสุดอบอุ่น", category: "รูปภาพ", aiTag: "Copilot", professions: ["designer", "founder"],
    body: `Isometric 3D illustration of a cozy two-story coffee shop seen from above, open front wall showing the barista counter, customers reading, plants on the balcony, warm evening lights, soft pastel colors, clean low-poly style on a plain background, wide 16:9 landscape, no text` + tip("มุมมองไอโซเมตริกเหมาะกับภาพอธิบายพื้นที่ร้าน ใช้ทำเมนูหรือหน้าเว็บร้านได้"),
  },
  {
    id: "p28", creator: "tonkla", title: "ภาพอาหารไทยสไตล์นิตยสาร ข้าวซอยไก่", category: "รูปภาพ", aiTag: "Gemini", professions: ["photographer", "seller", "creator"],
    body: `Editorial food photography of a bowl of Northern Thai khao soi with chicken, crispy noodles on top, lime and pickled mustard greens on the side, dark wooden table, soft side light from a window, shallow depth of field, steam rising, overhead 45-degree angle, wide 16:9 landscape, no text` + tip("บอกมุมกล้องและทิศทางแสงเสมอ ภาพอาหารจะดูน่ากินและเหมือนภาพถ่ายจริงมากขึ้น"),
  },
  {
    id: "p29", creator: "tonkla", title: "ภาพสินค้าลอยตัว หูฟังไร้สายบนพื้นหลังพาสเทล", category: "รูปภาพ", aiTag: "ChatGPT", professions: ["seller", "marketer", "photographer"],
    body: `Product photo of white wireless earbuds and their open charging case floating in mid-air, soft pastel lilac background, gentle shadow below, clean studio lighting, minimal composition, generic product with no logo or brand name, high detail, wide 16:9 landscape, no text` + tip("ใส่ \"no logo or brand name\" ทุกครั้ง เพื่อไม่ให้ภาพไปคล้ายสินค้าของแบรนด์อื่น"),
  },
  {
    id: "p30", creator: "tonkla", title: "ภาพเครื่องดื่มเย็น ๆ ชาไทยเห็นหยดน้ำ", category: "รูปภาพ", aiTag: "Gemini", professions: ["seller", "photographer"],
    body: `Commercial beverage photo of an iced Thai milk tea in a tall clear glass, visible condensation droplets, orange tea gradient with a milk swirl, ice cubes, a few star anise and tea leaves around the base, bright orange gradient background, crisp lighting, wide 16:9 landscape, no text` + tip("คำว่า \"condensation droplets\" ทำให้แก้วดูเย็นชื่นใจ เหมาะกับภาพโปรโมชันหน้าร้อน"),
  },
  {
    id: "p31", creator: "tonkla", title: "ภาพ Flat lay โต๊ะทำงานนักออกแบบ", category: "รูปภาพ", aiTag: "Copilot", professions: ["designer", "photographer", "creator"],
    body: `Flat lay photo from directly above of a designer's desk: a sketchbook with pencil sketches, color swatches, a graphics tablet, a small succulent and a cup of latte, neatly arranged on a light oak surface, soft daylight, calm neutral colors, generic items with no logos, wide 16:9 landscape, no text` + tip("Flat lay คือการถ่ายจากด้านบนตรง ๆ จัดของให้มีระยะห่างเท่า ๆ กันจะดูเป็นระเบียบ"),
  },
  {
    id: "p32", creator: "mew", title: "โปสเตอร์งานดนตรีในสวน พร้อมพื้นที่ใส่ข้อความ", category: "รูปภาพ", aiTag: "ChatGPT", professions: ["designer", "marketer"],
    body: `Event poster artwork for an evening music night in a garden: string lights hanging between trees, a small outdoor stage with an acoustic guitar, picnic blankets, warm dusk sky in orange and purple, retro screen-print texture, large empty area at the top for the event title, wide 16:9 landscape, no text` + tip("ให้ AI เว้นพื้นที่ว่างไว้ แล้วใส่ชื่องานและวันที่เองใน Canva ตัวอักษรภาษาไทยจะถูกต้องกว่าให้ AI เขียน"),
  },
  {
    id: "p33", creator: "mew", title: "มาสคอตน่ารักสำหรับร้านขนมไทย", category: "รูปภาพ", aiTag: "Gemini", professions: ["designer", "seller", "founder"],
    body: `Cute mascot character for a Thai dessert shop: a smiling round coconut wearing a small pandan-leaf hat, simple flat vector style, two colors only (pandan green and cream) with a dark outline, shown in three poses (waving, holding a dessert, winking), plain white background, wide 16:9 landscape, no text` + tip("สั่งหลายท่าในภาพเดียว จะได้มาสคอตที่หน้าตาเหมือนกันทุกท่าไว้ใช้ต่อ"),
  },
  {
    id: "p34", creator: "mew", title: "ลายไทยร่วมสมัยสำหรับบรรจุภัณฑ์", category: "รูปภาพ", aiTag: "ChatGPT", professions: ["designer", "seller"],
    body: `Seamless repeating pattern inspired by traditional Thai motifs (lotus, kanok flame shapes and small elephants) redrawn in a modern minimal line style, gold lines on a deep indigo background, balanced spacing suitable for packaging and gift wrap, flat 2D, wide 16:9 landscape, no text` + tip("คำว่า \"seamless repeating pattern\" ทำให้นำภาพไปต่อกันเป็นลายยาว ๆ ได้โดยไม่เห็นรอยต่อ"),
  },
  {
    id: "p35", creator: "boss", title: "ภาพปกคลิปทำอาหาร เว้นที่ใส่หัวข้อ", category: "วิดีโอ/คอนเทนต์", aiTag: "Gemini", professions: ["creator", "marketer"],
    body: `Bright YouTube thumbnail background for a quick Thai cooking video: a sizzling wok of pad kra pao with a fried egg on the right side, flames and steam, high contrast and saturated colors, dramatic lighting, the left half kept clean and slightly darker for a large headline, wide 16:9 landscape, no text` + tip("วางอาหารไว้ฝั่งขวาและเว้นฝั่งซ้ายให้มืดลงนิดหน่อย ตัวหนังสือที่ใส่ทีหลังจะอ่านง่าย"),
  },
  {
    id: "p36", creator: "boss", title: "แบนเนอร์ช่องไลฟ์เกม โทนนีออน", category: "วิดีโอ/คอนเทนต์", aiTag: "ChatGPT", professions: ["creator"],
    body: `Channel banner background for a gaming live stream: a futuristic neon city skyline at night, purple and cyan glowing lights, a subtle grid floor in synthwave style, light rain reflections, the center area kept simple for a channel name, original design with no game characters or logos, wide 16:9 landscape, no text` + tip("ระบุว่า \"no game characters or logos\" เพื่อเลี่ยงตัวละครที่มีลิขสิทธิ์"),
  },
  {
    id: "p37", creator: "boss", title: "ภาพโฆษณาโปรลดราคา 11.11 (ไม่มีโลโก้แบรนด์)", category: "การตลาด", aiTag: "Copilot", professions: ["marketer", "seller"],
    body: `Festive online shopping sale banner artwork: 3D gift boxes, shopping bags and floating coupons bursting out of a smartphone, red and gold color scheme with confetti, glossy 3D render style, generic items with no brand logos, empty space on the left for the sale headline, wide 16:9 landscape, no text` + tip("ใส่ตัวเลขลดราคาและชื่อร้านเองภายหลัง จะแก้โปรโมชันได้โดยไม่ต้องสร้างภาพใหม่"),
  },
  {
    id: "p38", creator: "praew", title: "ภาพประกอบบทเรียน วัฏจักรชีวิตผีเสื้อ", category: "รูปภาพ", aiTag: "Gemini", professions: ["teacher", "student"],
    body: `Educational illustration for primary school students showing the four stages of the butterfly life cycle (egg on a leaf, caterpillar, chrysalis, butterfly) arranged in a circle with curved arrows between them, friendly cartoon style, bright clear colors, white background, large and simple shapes, wide 16:9 landscape, no text` + tip("ไม่ให้ AI ใส่ตัวอักษร แล้วครูพิมพ์ชื่อแต่ละระยะเป็นภาษาไทยเองบนสไลด์"),
  },
  {
    id: "p39", creator: "praew", title: "ภาพบรรยากาศเมืองโบราณสุโขทัยยามเย็น", category: "รูปภาพ", aiTag: "ChatGPT", professions: ["teacher", "student", "creator"],
    body: `Digital painting of the ancient Sukhothai historical park at sunset: lotus-bud shaped chedi and a large seated Buddha statue reflected in a calm pond, golden light, a few visitors in modern clothes for scale, respectful and peaceful atmosphere, realistic painterly style, wide 16:9 landscape, no text` + tip("ภาพสถานที่ทางศาสนาควรสั่งให้ \"respectful\" และไม่ดัดแปลงองค์พระให้ผิดไปจากจริง"),
  },
  {
    id: "p40", creator: "non", title: "ชุดไอคอน 3D สำหรับแอปการเงิน", category: "รูปภาพ", aiTag: "Gemini", professions: ["developer", "designer", "finance"],
    body: `A set of 6 glossy 3D icons for a personal finance app (wallet, piggy bank, coins, credit card, rising chart, shield), soft clay render style, matching mint green and white color scheme, rounded shapes, consistent lighting from the top left, arranged in a neat row on a light background, wide 16:9 landscape, no text` + tip("สั่งเป็นชุดในภาพเดียว แสงและสีของไอคอนทุกตัวจะเข้ากัน"),
  },
];

/** คอมเมนต์ตัวอย่าง (เขียนให้สุภาพ ไม่มีข้อมูลส่วนบุคคล) */
export const DEMO_COMMENTS = {
  image: [
    "ลองแล้วสวยมากค่ะ ได้ภาพใกล้เคียงตัวอย่างเลย",
    "เปลี่ยนสีเป็นโทนฟ้าแล้วก็ยังสวยครับ ขอบคุณที่แชร์",
    "ชอบเคล็ดลับเรื่อง no text มาก ภาพไม่มีตัวอักษรมั่วแล้ว",
    "ใช้ทำปกเพจร้านได้เลย ประหยัดเวลาไปเยอะ",
    "ลองกับอีกเครื่องมือหนึ่งได้ผลต่างกันนิดหน่อย แต่ยังดีอยู่",
    "บันทึกไว้แล้ว เดี๋ยวลองทำเป็นชุดดูครับ",
    "อยากให้ทำแบบแนวตั้งสำหรับสตอรี่ด้วยค่ะ",
    "ระบุมุมกล้องแล้วภาพดูโปรขึ้นจริง",
  ],
  general: [
    "ใช้ได้ดีมากครับ ประหยัดเวลาไปเยอะ",
    "โครง Prompt ชัดเจน ปรับใช้กับงานตัวเองได้ง่าย",
    "ขอบคุณที่แชร์ค่ะ ลองแล้วได้ผลดี",
  ],
};
