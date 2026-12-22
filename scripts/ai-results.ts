/**
 * สร้าง "ผลลัพธ์จริง" ของโพสต์ทางการ โดยส่ง Prompt ของแต่ละโพสต์ไปยัง AI ตัวเดียวกับแท็กของโพสต์
 * ผ่าน API ที่เข้ากันได้กับ OpenAI (เช่น https://gen.ai.kku.ac.th/api/v1)
 *
 *   ตั้งค่า (ห้าม commit คีย์): ใส่ใน .env.local หรือ PowerShell
 *     $env:AI_API_KEY = "sk_..."
 *     $env:AI_BASE_URL = "https://gen.ai.kku.ac.th/api/v1"   (ค่าเริ่มต้น)
 *
 *   npx tsx scripts/ai-results.ts models            ดูรายชื่อโมเดลที่ใช้ได้ + โมเดลที่สคริปต์จะเลือก
 *   npx tsx scripts/ai-results.ts run               สร้างผลลัพธ์ทุกโพสต์ที่ยังไม่มี
 *   npx tsx scripts/ai-results.ts run p3 p9         เฉพาะบางโพสต์ (สร้างใหม่ทับของเดิม)
 *
 * ผลลัพธ์
 *   - โพสต์สร้างภาพ  → public/images/posts/<id>.png      (ใช้เป็นรูปปกได้ทันที)
 *   - โพสต์ข้อความ   → scripts/ai-results/<id>.json      (คำตอบจริงของ AI + โมเดล + เวลา)
 *     แล้วแปลงเป็นภาพหน้าจอคำตอบด้วย: npx tsx scripts/ai-results.ts render  (ต้องมี Chrome/Edge)
 *
 * เลือกโมเดลเองได้: $env:MODEL_CHATGPT / MODEL_CLAUDE / MODEL_GEMINI / MODEL_IMAGE
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SEED_POSTS, type SeedPost } from "./seed-data";

// โหลด .env.local แบบง่าย (ไม่ต้องติดตั้งแพ็กเกจเพิ่ม)
for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\r\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const BASE = (process.env.AI_BASE_URL || "https://gen.ai.kku.ac.th/api/v1").replace(/\/$/, "");
const KEY = process.env.AI_API_KEY || "";
const OUT_JSON = join("scripts", "ai-results");
const OUT_IMG = join("public", "images", "posts");

/** ข้อมูลตัวอย่าง (สมมติ ไม่มีข้อมูลส่วนบุคคล) ที่ใช้แทนช่อง [ ... ] ในแต่ละ Prompt — ตรงกับ docs/IMAGE_PROMPTS.md */
const FILL: Record<string, Record<string, string>> = {
  p1: { "[วางเนื้อหาที่นี่]": "เทศบาลนครขอนแก่นประกาศปิดปรับปรุงถนนมิตรภาพช่วงหน้าศูนย์ราชการ ระยะทาง 1.2 กิโลเมตร ระหว่างวันที่ 1-15 พฤศจิกายน เวลา 22.00-05.00 น. เพื่อซ่อมผิวจราจรและระบบระบายน้ำ งบประมาณ 4.8 ล้านบาท ระหว่างนี้ขอให้ผู้ใช้รถเลี่ยงไปใช้ถนนประชาสโมสร และสามารถติดตามสถานการณ์ได้ทางเพจของเทศบาล หากมีเหตุฉุกเฉินโทรสายด่วน 1555" },
  p2: { "[วางที่นี่]": "เรียนคุณลูกค้า ขอแจ้งว่าของจะส่งช้า 3 วันเพราะรถขนส่งเสีย ขอโทษด้วยนะคะ" },
  p4: { "[วางโค้ดที่นี่]": "def average(nums):\n    if not nums:\n        return 0\n    total = 0\n    for n in nums:\n        total += n\n    return total / len(nums)\n\nprint(average([4, 8, 15]))" },
  p6: { "[ชื่อสินค้า]": "ครีมกันแดดเนื้อบางเบา", "[จุดเด่น]": "SPF50, ไม่เหนียว, กันน้ำ", "[เช่น วัยทำงานอายุ 25-35 ปี]": "วัยทำงานอายุ 25-35 ปี", "[ถ้ามี]": "-" },
  p7: { "[เช่น วิทยาศาสตร์ เรื่องวัฏจักรน้ำ]": "วิทยาศาสตร์ เรื่องวัฏจักรน้ำ", "[เช่น ป.5]": "ป.5", "[เช่น 35 คน]": "35 คน" },
  p8: { "[10]": "5", "[วางเนื้อหาบทเรียน]": "การสังเคราะห์ด้วยแสงเป็นกระบวนการที่พืชใช้พลังงานแสงเปลี่ยนคาร์บอนไดออกไซด์และน้ำเป็นน้ำตาลกลูโคส และปล่อยแก๊สออกซิเจนออกมา เกิดขึ้นในคลอโรพลาสต์ซึ่งมีคลอโรฟิลล์ทำหน้าที่ดูดกลืนแสง ปัจจัยที่มีผล ได้แก่ ความเข้มแสง ปริมาณคาร์บอนไดออกไซด์ และอุณหภูมิ" },
  p9: { "[ชื่อวิชา]": "ชีววิทยา", "[หัวข้อ]": "การสังเคราะห์ด้วยแสง" },
  p10: { "[วางบันทึก]": "ประชุมทีมการตลาด 20 ต.ค.\n- สรุปยอดเพจเดือนก่อน คนเข้าถึงลดลง 12%\n- น้ำฝนเสนอทำคลิปสั้นรีวิวสินค้าสัปดาห์ละ 2 คลิป\n- ต้องได้งบโฆษณาเพิ่ม 5,000 บาท ต้องให้หัวหน้าอนุมัติ\n- เอกจะทำสรุปคู่แข่ง 3 ราย ส่งก่อนวันศุกร์\n- ยังไม่ตัดสินใจเรื่องจ้างอินฟลูเอนเซอร์\n- นัดประชุมครั้งถัดไปวันอังคารหน้า" },
  p11: { "[เช่น Node.js + Express]": "Node.js + Express", "[วางโค้ด]": "app.get('/user', async (req, res) => {\n  const id = req.query.id;\n  const rows = await db.query(\"SELECT * FROM users WHERE id = '\" + id + \"'\");\n  res.send('<h1>สวัสดี ' + rows[0].name + '</h1>');\n});" },
  p12: { "[ชื่อร้าน]": "Baan Kafae" },
  p13: { "[หัวข้อ]": "3 เมนูอาหารกล่องประหยัดสำหรับวัยทำงาน", "[กลุ่มผู้ชม]": "พนักงานออฟฟิศ" },
  p14: { "[หัวข้อคลิป เช่น เที่ยวเชียงใหม่ 3 วัน งบ 3,000]": "เที่ยวเชียงใหม่ 3 วัน งบ 3,000" },
  p15: { "[ชื่อตำแหน่ง]": "Junior Graphic Designer", "[หน้าที่]": "ออกแบบสื่อโซเชียลและสื่อสิ่งพิมพ์ของบริษัท", "[คุณสมบัติ]": "ใช้ Figma/Illustrator ได้ มีพอร์ตผลงาน", "[สวัสดิการ]": "ประกันสุขภาพ ทำงานที่บ้านได้สัปดาห์ละ 2 วัน" },
  p16: { "[วางตาราง หรือแนบไฟล์ CSV]": "เดือน,สินค้า A,สินค้า B,สินค้า C,สินค้า D\nพ.ค.,120,80,45,60\nมิ.ย.,135,78,50,58\nก.ค.,150,70,62,61\nส.ค.,148,65,70,64\nก.ย.,170,60,85,66\nต.ค.,182,55,96,63" },
  p17: { "[เช่น การป้องกันการหกล้มในผู้สูงอายุ]": "การป้องกันการหกล้มในผู้สูงอายุ" },
  p18: { "[หัวข้อ]": "การใช้ Generative AI ในการเรียนรู้ของนักศึกษาไทย" },
  p19: { "[ประเภทธุรกิจ ทำเล กลุ่มลูกค้า]": "ร้านกาแฟเล็ก ๆ หน้ามหาวิทยาลัย ลูกค้าหลักเป็นนักศึกษา", "[คู่แข่ง]": "ร้านกาแฟเครือข่ายใหญ่" },
  p20: { "[เช่น อบอุ่น เป็นกันเอง ไม่หรูเกินไป]": "อบอุ่น เป็นกันเอง ไม่หรูเกินไป", "[เช่น นักท่องเที่ยวต่างชาติ]": "นักท่องเที่ยวต่างชาติ", "[เช่น ชื่อเมนู ชื่อร้าน]": "ชื่อเมนูภาษาไทย", "[วางข้อความ]": "ต้มยำกุ้ง: ต้มยำน้ำข้นรสจัดจ้าน ใส่กุ้งแม่น้ำตัวโต\nผัดกะเพราหมูกรอบ: หมูกรอบผัดใบกะเพรา เสิร์ฟพร้อมไข่ดาว\nข้าวเหนียวมะม่วง: มะม่วงน้ำดอกไม้สุกหวาน ราดกะทิสด" },
  p21: { "[เช่น สวนสาธารณะ ช่วง 16:30-17:30]": "สวนสาธารณะ ช่วง 16:30-17:30", "[กล้อง เลนส์ แฟลช/รีเฟล็กซ์]": "กล้องมิเรอร์เลส + เลนส์ 50mm + รีเฟล็กซ์", "[เช่น ธรรมชาติ อบอุ่น]": "ธรรมชาติ อบอุ่น" },
  p22: { "[ชื่อตำแหน่ง]": "Customer Success", "[เช่น การทำงานเป็นทีม การแก้ปัญหา]": "การสื่อสาร การแก้ปัญหา" },
  p41: { "[ชื่อหน่วยงาน]": "เทศบาลตำบลตัวอย่าง", "[ตำแหน่งผู้รับ]": "อธิการบดีมหาวิทยาลัยตัวอย่าง", "[เช่น ขอความอนุเคราะห์วิทยากร]": "ขอความอนุเคราะห์วิทยากร", "[เหตุผลและความเป็นมา]": "เทศบาลจะจัดอบรมการใช้ AI อย่างปลอดภัยให้เจ้าหน้าที่", "[รายละเอียด วันเวลา สถานที่]": "ขอวิทยากร 1 คน บรรยายวันที่ 12 มีนาคม 2570 เวลา 09.00-12.00 น. ณ ห้องประชุมเทศบาล ผู้เข้าอบรม 60 คน", "[ถ้ามี]": "กำหนดการอบรม 1 ฉบับ" },
  p42: { "[ชื่อโครงการ]": "อบรมเชิงปฏิบัติการสร้างสื่อการสอนด้วย AI", "[ปัญหาหรือนโยบายที่เกี่ยวข้อง]": "ครูใช้เวลาเตรียมสื่อมาก และยังไม่มั่นใจในการใช้ AI", "[เช่น ครู 40 คน]": "ครู 40 คน", "[รายละเอียด]": "วันที่ 20 กุมภาพันธ์ 2570 เวลา 08.30-16.30 น. ห้องคอมพิวเตอร์ 1", "[รายการและจำนวนเงิน]": "ค่าอาหารกลางวัน 4,000 บาท ค่าอาหารว่าง 2,800 บาท ค่าเอกสาร 1,200 บาท จากเงินอุดหนุนโรงเรียน" },
  p43: { "[เช่น ผู้เช่า / ผู้รับจ้าง]": "ผู้เช่า", "[เช่น เงินประกัน การเลิกสัญญาก่อนกำหนด]": "เงินประกันและการย้ายออกก่อนกำหนด", "[วางเนื้อหาสัญญา]": "ข้อ 1 ผู้เช่าเช่าห้องพักเลขที่ [ปิดไว้] ค่าเช่าเดือนละ 4,500 บาท ชำระภายในวันที่ 5\nข้อ 2 ผู้เช่าวางเงินประกัน 9,000 บาท คืนภายใน 30 วันหลังย้ายออก หักค่าเสียหายได้\nข้อ 3 สัญญามีกำหนด 12 เดือน หากผู้เช่าย้ายออกก่อน ผู้ให้เช่าริบเงินประกันทั้งหมด\nข้อ 4 ผู้ให้เช่าเข้าตรวจห้องได้โดยแจ้งล่วงหน้า 1 วัน" },
  p44: { "[วางบันทึกที่ปิดข้อมูลส่วนบุคคลแล้ว]": "นาย ก. เล่าว่าต้นเดือนมีนาคมให้นาย ข. ยืมเงิน 30,000 บาท ตกลงคืนภายใน 3 เดือน มีแชตยืนยัน\nวันที่ 10 มิถุนายน นาย ข. โอนคืน 5,000 บาท แล้วบอกว่าที่เหลือขอผ่อน\nนาย ก. คิดว่านาย ข. ไม่ตั้งใจคืน เพราะเห็นซื้อโทรศัพท์ใหม่\nช่วงท้ายนาย ก. บอกว่ายอดที่ให้ยืมคือ 35,000 บาท เพราะให้เงินสดเพิ่มอีกครั้ง จำวันไม่ได้" },
  p45: { "[ประเภทสินค้า]": "แก้วเซรามิกทำมือ", "[เช่น 09.00-18.00 น.]": "09.00-18.00 น.", "[รายละเอียด]": "ค่าส่ง 50 บาท ถึงภายใน 2-4 วัน", "[เงื่อนไข]": "ของแตกจากขนส่งส่งใหม่ฟรี ต้องมีรูปและแจ้งภายใน 3 วัน", "[เช่น เป็นกันเอง ลงท้ายด้วยค่ะ]": "เป็นกันเอง ลงท้ายด้วยค่ะ" },
  p46: { "[ชื่อสินค้า ขนาด ราคา]": "กระเป๋าผ้ากันน้ำ ขนาด 15 ลิตร 290 บาท", "[ปัญหา]": "ฝนตกแล้วของในกระเป๋าเปียก", "[เช่น เทน้ำใส่ให้ดูว่าไม่ซึม]": "เทน้ำใส่แล้วเปิดให้ดูว่ากระดาษข้างในไม่เปียก", "[ถ้ามี]": "ลดเหลือ 259 บาท ถึงสิ้นเดือน" },
  p47: { "[เช่น ใบสมัครงาน / แฟ้มประวัติผู้ป่วย / ใบเสร็จลูกค้า]": "ใบสมัครงาน", "[เช่น สรุปจุดเด่นของผู้สมัคร]": "สรุปจุดเด่นของผู้สมัครเทียบกับคุณสมบัติที่ประกาศ" },
  p48: { "[เช่น ขอเลื่อนส่งงานไปวันศุกร์ เพราะข้อมูลยังไม่ครบ]": "ขอเลื่อนส่งงานไปวันศุกร์ เพราะข้อมูลยังไม่ครบ", "[เช่น อาจารย์ที่ปรึกษา / หัวหน้า / เพื่อนร่วมทีม]": "อาจารย์ที่ปรึกษา", "[เช่น อีเมล / LINE / หนังสือราชการ]": "อีเมล" },
};

type Family = "chatgpt" | "claude" | "gemini";
const FAMILY_OF_TAG: Record<string, Family | undefined> = { ChatGPT: "chatgpt", Claude: "claude", Gemini: "gemini" };

function fill(p: SeedPost) {
  let text = p.body;
  for (const [k, v] of Object.entries(FILL[p.id] ?? {})) text = text.split(k).join(v);
  return text;
}

/** Prompt สร้างภาพ: ใช้เฉพาะย่อหน้าแรก (ส่วน "เคล็ดลับ" เป็นคำแนะนำสำหรับคนอ่าน) และตัดพารามิเตอร์เฉพาะ Midjourney (--ar, --style) */
function imagePrompt(p: SeedPost) {
  return fill(p).split(/\n\s*\n/)[0].replace(/\s--\w+\s+\S+/g, "").trim() + "\n\nWide 16:9 landscape image.";
}

/** โพสต์ที่ Prompt เป็นคำสั่ง "สร้างภาพ" (ผลลัพธ์คือรูป) — p21 อยู่หมวดรูปภาพแต่เป็นคำถามวางแผนถ่ายภาพ จึงตอบเป็นข้อความ */
const IMAGE_POSTS = new Set(["p3", "p5", "p12", "p14"]);
const isImagePost = (p: SeedPost) => IMAGE_POSTS.has(p.id);

async function api<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${path}: ${text.slice(0, 400)}`);
  return JSON.parse(text) as T;
}

async function listModels(): Promise<string[]> {
  const r = await api<{ data?: { id: string }[] } | { id: string }[]>("/models");
  const arr = Array.isArray(r) ? r : (r.data ?? []);
  return arr.map((m) => m.id).sort();
}

const NOT_CHAT = /embed|whisper|tts|audio|realtime|moderation|image|imagen|dall|vision-preview|transcribe|search/i;
function pick(models: string[], fam: Family | "image"): string | undefined {
  const env = { chatgpt: "MODEL_CHATGPT", claude: "MODEL_CLAUDE", gemini: "MODEL_GEMINI", image: "MODEL_IMAGE" }[fam];
  if (process.env[env]) return process.env[env];
  const prefs: Record<string, RegExp[]> = {
    chatgpt: [/^gpt/i],
    claude: [/claude.*(sonnet|opus)/i, /claude/i],
    gemini: [/^gemini/i],
    image: [/gemini.*image/i, /imagen/i, /gpt-image/i, /dall-?e/i],
  };
  // เลือกรุ่นใหม่สุดก่อน และไม่เลือกรุ่นย่อส่วน (lite / mini / nano) เว้นแต่ไม่มีรุ่นอื่น
  const ver = (m: string) => Number((m.match(/(\d+(?:\.\d+)?)/) ?? ["", "0"])[1]);
  const small = /lite|mini|nano|small/i;
  const pool = (fam === "image" ? models : models.filter((m) => !NOT_CHAT.test(m)))
    .slice()
    .sort((a, b) => Number(small.test(a)) - Number(small.test(b)) || ver(b) - ver(a));
  for (const re of prefs[fam]) {
    const m = pool.find((x) => re.test(x));
    if (m) return m;
  }
  return undefined;
}

/* ---------------- ภาพ ---------------- */
async function generateImage(model: string, prompt: string): Promise<Buffer> {
  const errors: string[] = [];
  // 1) มาตรฐาน OpenAI Images
  try {
    const r = await api<{ data: { b64_json?: string; url?: string }[] }>("/images/generations", { model, prompt, n: 1, size: "1536x1024" });
    const d = r.data?.[0];
    if (d?.b64_json) return Buffer.from(d.b64_json, "base64");
    if (d?.url) return dataOrUrl(d.url);
  } catch (e) {
    errors.push(String((e as Error).message));
  }
  // 2) โมเดลที่ตอบภาพผ่าน chat (เช่น Gemini image) — รองรับหลายรูปแบบคำตอบ
  try {
    const r = await api<any>("/chat/completions", { model, messages: [{ role: "user", content: prompt }], modalities: ["image", "text"] });
    const msg = r.choices?.[0]?.message ?? {};
    const candidates: string[] = [];
    for (const im of msg.images ?? []) candidates.push(im?.image_url?.url ?? im?.url ?? im?.b64_json);
    if (Array.isArray(msg.content)) {
      for (const part of msg.content) {
        candidates.push(part?.image_url?.url, part?.inline_data?.data && `data:${part.inline_data.mime_type};base64,${part.inline_data.data}`, part?.b64_json);
      }
    } else if (typeof msg.content === "string") {
      const m = msg.content.match(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/) ?? msg.content.match(/https?:\/\/\S+\.(?:png|jpe?g|webp)/i);
      if (m) candidates.push(m[0]);
    }
    const hit = candidates.find(Boolean);
    if (hit) return dataOrUrl(hit);
    errors.push("chat/completions: ไม่พบรูปในคำตอบ " + JSON.stringify(msg).slice(0, 300));
  } catch (e) {
    errors.push(String((e as Error).message));
  }
  throw new Error(errors.join("\n   "));
}

async function dataOrUrl(s: string): Promise<Buffer> {
  if (s.startsWith("data:")) return Buffer.from(s.split(",")[1], "base64");
  if (/^[A-Za-z0-9+/=]{200,}$/.test(s)) return Buffer.from(s, "base64");
  const r = await fetch(s);
  if (!r.ok) throw new Error(`ดาวน์โหลดรูปไม่ได้ ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/* ---------------- ข้อความ ---------------- */
/** ภาษาไทยใช้ token มาก และบางโมเดลคิดก่อนตอบ → ให้งบ token มากพอ ถ้าคำตอบถูกตัด (finish_reason = length) จะถามใหม่ด้วยงบที่มากขึ้น */
async function chat(model: string, prompt: string): Promise<{ text: string; finish: string }> {
  let last = { text: "", finish: "" };
  for (const max of [8000, 16000]) {
    const r = await api<any>("/chat/completions", { model, messages: [{ role: "user", content: prompt }], max_tokens: max });
    const ch = r.choices?.[0];
    const c = ch?.message?.content;
    const text = (Array.isArray(c) ? c.map((x: any) => x?.text ?? "").join("") : String(c ?? "")).trim();
    last = { text, finish: String(ch?.finish_reason ?? "") };
    if (text && last.finish !== "length") return last;
  }
  if (!last.text) throw new Error("คำตอบว่าง");
  return last; // ยังถูกตัด — บันทึกไว้แต่แจ้งเตือน
}

async function main() {
  const [cmd = "help", ...ids] = process.argv.slice(2);
  if (cmd === "render") {
    const { renderAll } = await import("./ai-results-render");
    await renderAll(ids);
    return;
  }
  if (!KEY) throw new Error("ยังไม่ได้ตั้ง AI_API_KEY (ใส่ใน .env.local หรือ $env:AI_API_KEY)");
  const models = await listModels();
  const chosen = { chatgpt: pick(models, "chatgpt"), claude: pick(models, "claude"), gemini: pick(models, "gemini"), image: pick(models, "image") };

  if (cmd === "models") {
    console.log(`โมเดลทั้งหมด ${models.length} รายการจาก ${BASE}:\n  ` + models.join("\n  "));
    console.log("\nโมเดลที่จะใช้ (เปลี่ยนได้ด้วย $env:MODEL_CHATGPT / MODEL_CLAUDE / MODEL_GEMINI / MODEL_IMAGE):");
    console.log(chosen);
    return;
  }
  if (cmd !== "run") {
    console.log("ใช้: npx tsx scripts/ai-results.ts models | run [p1 p3 ...] | render [p1 ...]");
    return;
  }

  mkdirSync(OUT_JSON, { recursive: true });
  mkdirSync(OUT_IMG, { recursive: true });
  const targets = SEED_POSTS.filter((p) => p.type === "prompt" && (ids.length ? ids.includes(p.id) : true));
  const report: string[] = [];
  for (const p of targets) {
    const fam = FAMILY_OF_TAG[p.aiTag];
    if (!fam) {
      report.push(`ข้าม ${p.id} — แท็ก AI "${p.aiTag}" ไม่มีใน API นี้ (เปลี่ยนแท็กใน scripts/seed-data.ts หรือแคปจากเครื่องมือจริงเอง)`);
      continue;
    }
    try {
      if (isImagePost(p)) {
        const out = join(OUT_IMG, `${p.id}.png`);
        if (!ids.length && ["png", "webp", "jpg"].some((e) => existsSync(join(OUT_IMG, `${p.id}.${e}`)))) {
          report.push(`มีรูปแล้ว ${p.id}`);
          continue;
        }
        if (fam !== "gemini" && fam !== "chatgpt") throw new Error(`ไม่มีโมเดลสร้างภาพของ ${p.aiTag}`);
        const model = chosen.image;
        if (!model) throw new Error("ไม่พบโมเดลสร้างภาพ — ตั้ง $env:MODEL_IMAGE");
        const prompt = imagePrompt(p);
        console.log(`… ${p.id} สร้างภาพด้วย ${model}`);
        writeFileSync(out, await generateImage(model, prompt));
        writeFileSync(join(OUT_JSON, `${p.id}.json`), JSON.stringify({ id: p.id, kind: "image", aiTag: p.aiTag, model, prompt, file: out, createdAt: new Date().toISOString() }, null, 2));
        report.push(`สร้างภาพ ${p.id} → ${out} (${model})`);
      } else {
        const out = join(OUT_JSON, `${p.id}.json`);
        if (!ids.length && existsSync(out)) {
          report.push(`มีผลลัพธ์แล้ว ${p.id}`);
          continue;
        }
        const model = chosen[fam];
        if (!model) throw new Error(`ไม่พบโมเดลของ ${p.aiTag}`);
        const prompt = fill(p);
        console.log(`… ${p.id} ถาม ${model}`);
        const { text: answer, finish } = await chat(model, prompt);
        writeFileSync(out, JSON.stringify({ id: p.id, kind: "text", title: p.title, aiTag: p.aiTag, model, prompt, answer, finishReason: finish, createdAt: new Date().toISOString() }, null, 2));
        report.push(finish === "length" ? `⚠ คำตอบ ${p.id} ยังถูกตัดกลางคัน (${model}) — ลองรันใหม่หรือเปลี่ยนโมเดล` : `ได้คำตอบ ${p.id} (${model}, ${answer.length} ตัวอักษร)`);
      }
    } catch (e) {
      report.push(`ผิดพลาด ${p.id}: ${(e as Error).message}`);
    }
  }
  console.log("\n" + report.join("\n"));
  console.log("\nขั้นต่อไป: npx tsx scripts/ai-results.ts render  → แปลงคำตอบข้อความเป็นรูปใน public/images/posts/");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
