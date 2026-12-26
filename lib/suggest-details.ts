/**
 * เลือกหมวดหมู่ อาชีพ และ AI ให้ก่อนจากข้อความที่ผู้เขียนพิมพ์ (หน้าสร้างโพสต์)
 * - นับคำสำคัญ คำในชื่อมีน้ำหนักมากกว่าในเนื้อหา ไม่ส่งข้อความออกนอกเครื่อง
 * - ถ้าไม่มั่นใจจะไม่เลือกให้ (คืน null / ว่าง) แล้วให้ผู้เขียนเลือกเอง ไม่เดาแทน
 * - AI เลือกให้เฉพาะเมื่อผู้เขียนเอ่ยชื่อเองหรือรู้จากลิงก์ เพราะ Prompt ส่วนใหญ่ใช้ได้กับหลายตัว
 * - ผู้เขียนแก้ได้ทุกช่อง วัดความแม่นกับโพสต์ตัวอย่างใน tests/suggest-details.test.ts
 */
import { TAGS_AI } from "./data";
import { PROFESSIONS } from "./professions";
import { INSTALL_STEPS } from "@/lib/skill-steps";

export interface DetailSuggestion {
  category: string | null;
  professions: string[];
  aiTag: string | null;
}

type Kw = string | RegExp;
type Weighted = [Kw, number];
const w = (n: number, ...kws: Kw[]): Weighted[] => kws.map((k) => [k, n]);

/* คำไทยไม่มีช่องว่างคั่น จึงต้องกันคำที่ไปตรงกลางคำอื่น */
const PICTURE = /(?<!สุ|สุข|คุณ|อาชี|เสถียร|ประสิทธิ|ศักย|กาย)ภาพ(?!รวม|ยนตร์)/;
const IMAGE = /รูป(?!แบบ|ธรรม|ประโยค|คดี)/;
const EXAM = /(?<!ตรวจ|ทด|ประกอบ)สอบ(?!ถาม|ทาน|สวน)/;
const TRANSLATE = /แปล(?!ง|ก)/;

/** น้ำหนัก 3 = บอกหมวดได้ชัด, 2 = ค่อนข้างชัด, 1 = เสริม */
const CATEGORY_KW: Record<string, Weighted[]> = {
  "งาน/เอกสาร": [
    ...w(3, "หนังสือราชการ", "บันทึกข้อความ", "อีเมล", "รายงานการประชุม", "สรุปเอกสาร", "สัญญา", "สมัครงาน", "สัมภาษณ์งาน", ".docx", ".xlsx", ".pptx"),
    ...w(2, "เอกสาร", "ประชุม", "รายงาน", "จดหมาย", "แบบฟอร์ม", "เช็กลิสต์", "ขั้นตอนทำงาน", "แผ่นพับ", "คดี", "ทนาย", "word", "excel", "powerpoint", "สไลด์"),
    ...w(1, "สรุป", "ตาราง", "ไทม์ไลน์", "ระดับภาษา", "วางแผนงาน", "หน่วยงาน"),
  ],
  การตลาด: [
    ...w(3, "แคปชัน", "แคปชั่น", "แฮชแท็ก", "โฆษณา", "การตลาด", "แคมเปญ", "โปรโมต", "ตอบแชต", "โพสต์ขาย"),
    ...w(2, "ขายของ", "โปรโมชัน", "โปรโมชั่น", "ร้านค้า", "กลุ่มเป้าหมาย"),
    ...w(1, "ลูกค้า", "สินค้า", "แบรนด์"),
  ],
  เขียนโค้ด: [
    ...w(3, "โค้ด", "source code", "python", "javascript", "typescript", "react", "sql", "บั๊ก", "debug", "ฟังก์ชัน", "gemini cli", "เทอร์มินัล"),
    ...w(2, "โปรแกรมเมอร์", "นักพัฒนา", "ช่องโหว่", "api", "github", "คอมไพล์"),
  ],
  รูปภาพ: [
    ...w(3, "ภาพประกอบ", "โลโก้", "วาดภาพ", "สร้างภาพ", "ภาพสินค้า", "ภาพปก", "ถ่ายภาพ", "ภาพถ่าย", "สติกเกอร์", "โปสเตอร์", "แบนเนอร์", "illustration", "photograph", "photo of", "logo", "watercolor", "lighting", "vector", "portrait"),
    ...w(2, "วาด", "มาสคอต", "ลายผ้า", "ไอคอน", "อินโฟกราฟิก", "background", "composition", "color palette", "render"),
    ...w(1, PICTURE, IMAGE, "สไตล์"),
  ],
  การเรียน: [
    ...w(3, "แผนการสอน", "ข้อสอบ", "ติวเตอร์", "การบ้าน", "บทเรียน", "ใบงาน", "ทบทวนวรรณกรรม", "วิทยานิพนธ์", "active learning", "bloom"),
    ...w(2, "นักเรียน", "นักศึกษา", "ทบทวน", "วรรณกรรม", "งานวิจัย", "วิชา", "ก่อนสอบ"),
    ...w(1, "เรียน", "สอน"),
  ],
  แปลภาษา: [...w(3, "แปลไทย", "แปลภาษา", "แปลเป็น", "ช่วยแปล", "translate", "นักแปล"), ...w(2, "ภาษาอังกฤษ", "ไทย-อังกฤษ", "ต้นฉบับ")],
  "วิดีโอ/คอนเทนต์": [...w(3, "สคริปต์คลิป", "คลิปสั้น", "tiktok", "youtube shorts", "พอดแคสต์", "storyboard"), ...w(2, "สคริปต์", "คลิป", "วิดีโอ", "reels", "hook", "วินาที", "ช่องไลฟ์")],
  ธุรกิจ: [
    ...w(3, "swot", "ยอดขาย", "แผนธุรกิจ", "คู่แข่ง", "ใบเสนอราคา", "โมเดลธุรกิจ", "วิเคราะห์ธุรกิจ"),
    ...w(2, "ธุรกิจ", "ต้นทุน", "กำไร", "งบการเงิน", "เสนอราคา", "นักลงทุน"),
    ...w(1, "รายได้", "ราคา"),
  ],
};

const PROFESSION_KW: Record<string, Weighted[]> = {
  student: w(2, "นักเรียน", "นักศึกษา", EXAM, "การบ้าน", "บทเรียน", "ติวเตอร์", "มือใหม่", "วิชา"),
  teacher: w(2, "ครู", "อาจารย์", "การสอน", "ข้อสอบ", "ใบงาน", "ผู้เรียน", "รูบริก", "บทเรียน"),
  office: w(2, "พนักงานออฟฟิศ", "หัวหน้า", "ประชุม", "เอกสาร", "อีเมล", "รายงาน", "เลขานุการ", "ธุรการ"),
  marketer: w(2, "นักการตลาด", "การตลาด", "แบรนด์", "แคมเปญ", "แคปชัน", "แคปชั่น", "โฆษณา", "กลุ่มเป้าหมาย", "แฮชแท็ก"),
  seller: w(2, "ขายของ", "สินค้า", "ร้าน", "ลูกค้า", "แม่ค้า", "พ่อค้า", "tiktok shop", "ออเดอร์"),
  developer: w(2, "โค้ด", "python", "javascript", "typescript", "react", "sql", "บั๊ก", "โปรแกรมเมอร์", "นักพัฒนา", "ฟังก์ชัน", "gemini cli", "เทอร์มินัล", "ช่องโหว่"),
  designer: w(2, "นักออกแบบ", "กราฟิก", "โลโก้", "ภาพประกอบ", "โปสเตอร์", "illustration", "logo", "color palette", "ลายผ้า", "ลายไทย", "มาสคอต", "บรรจุภัณฑ์"),
  creator: w(2, "ครีเอเตอร์", "คลิป", "สคริปต์", "tiktok", "youtube", "hook", "ช่องไลฟ์", "สติกเกอร์"),
  writer: w(2, "นักเขียน", "นักแปล", TRANSLATE, "บทความ", "เรียบเรียง", "บรรณาธิการ", "สำนวน", "ระดับภาษา", "น้ำเสียง"),
  hr: w(2, "สัมภาษณ์", "ผู้สมัคร", "สมัครงาน", "สรรหา", "ตำแหน่งงาน", "ฝ่ายบุคคล", "เรซูเม่"),
  finance: w(2, "บัญชี", "การเงิน", "ภาษี", "รายรับ", "รายจ่าย", "งบประมาณ", "ยอดขาย", ".xlsx"),
  health: w(2, "ผู้ป่วย", "พยาบาล", "แพทย์", "สุขศึกษา", "ผู้สูงอายุ", "คนไข้", "สาธารณสุข"),
  researcher: w(2, "วิจัย", "วรรณกรรม", "บทคัดย่อ", "แบบสอบถาม", "ระเบียบวิธี", "สมมติฐาน"),
  founder: w(2, "เจ้าของธุรกิจ", "เจ้าของกิจการ", "ผู้บริหาร", "ธุรกิจ", "คู่แข่ง", "swot", "สตาร์ทอัพ", "นักลงทุน"),
  legal: w(2, "กฎหมาย", "ทนาย", "สัญญา", "คดี", "ข้อพิพาท", "พยาน"),
  government: w(2, "ข้าราชการ", "ราชการ", "บันทึกข้อความ", "สารบรรณ", "ขออนุมัติ", "เทศบาล"),
  photographer: w(2, "ช่างภาพ", "ถ่ายภาพ", "ภาพถ่าย", "แต่งภาพ", "พอร์ตเทรต", "มุมกล้อง", "เลนส์", "photograph", "photo of", "มุมถ่าย"),
  other: w(2, "เกษตร", "งานช่าง", "ช่างซ่อม", "งานสวน", "แปลงผัก", "รับจ้าง", "ฟรีแลนซ์"),
};

/** ไม่พบคำของอาชีพไหนเลย แต่รู้หมวดแล้ว → อาชีพที่ใช้งานหมวดนั้นโดยตรง */
const CATEGORY_PROFESSION: Record<string, string> = {
  "งาน/เอกสาร": "office",
  การตลาด: "marketer",
  เขียนโค้ด: "developer",
  รูปภาพ: "designer",
  การเรียน: "student",
  แปลภาษา: "writer",
  "วิดีโอ/คอนเทนต์": "creator",
  ธุรกิจ: "founder",
};

const TITLE_BOOST = 3;
/** ต่ำกว่านี้ถือว่าไม่มั่นใจ ไม่เลือกให้ */
const MIN_SCORE = 3;
const MAX_PROFESSIONS = 2;

/** คำละติน (เช่น api, sql) ต้องเป็นคำเต็ม ส่วนคำไทยดูว่ามีอยู่ในข้อความ (คำที่กำกวมใช้ RegExp ด้านบน) */
function has(text: string, kw: Kw) {
  if (typeof kw !== "string") return kw.test(text);
  if (!/^[a-z][a-z ]*$/.test(kw)) return text.includes(kw);
  return new RegExp(`(?<![a-z])${kw}(?![a-z])`).test(text);
}
const scoreOf = (title: string, body: string, kws: Weighted[]) =>
  kws.reduce((sum, [k, n]) => sum + (has(title, k) ? n * TITLE_BOOST : 0) + (has(body, k) ? n : 0), 0);

/** เจ้าของลิงก์ → AI ที่ใช้ (ใช้กับสกิลเสริม AI) */
const LINK_AI: [RegExp, string][] = [
  [/(^|\.)(claude\.(com|ai)|anthropic\.com)$/, "Claude"],
  [/(^|\.)(openai\.com|chatgpt\.com)$/, "ChatGPT"],
  [/(^|\.)(geminicli\.com|gemini\.google\.com|ai\.google\.dev)$/, "Gemini"],
];
const GITHUB_AI: Record<string, string> = { anthropics: "Claude", openai: "ChatGPT", "google-gemini": "Gemini" };

function aiFromLink(link: string): string | null {
  try {
    const u = new URL(link);
    const host = u.hostname.toLowerCase();
    if (host === "github.com") return GITHUB_AI[u.pathname.split("/")[1]?.toLowerCase() ?? ""] ?? null;
    return LINK_AI.find(([re]) => re.test(host))?.[1] ?? null;
  } catch {
    return null;
  }
}

/** AI ที่ผู้เขียนเอ่ยชื่อเองเท่านั้น ถ้าเอ่ยหลายตัวจะไม่เลือกให้ */
function aiFromText(text: string): string | null {
  const named = TAGS_AI.filter((t) => /^[A-Za-z ]+$/.test(t) && has(text, t.toLowerCase()));
  return named.length === 1 ? named[0] : null;
}

export function suggestDetails(input: { title: string; body: string; link?: string }): DetailSuggestion {
  const title = input.title.toLowerCase();
  const body = input.body.toLowerCase();

  const cats = Object.entries(CATEGORY_KW)
    .map(([c, kws]) => [c, scoreOf(title, body, kws)] as const)
    .sort((a, b) => b[1] - a[1]);
  const category = cats[0][1] >= MIN_SCORE && cats[0][1] > cats[1][1] ? cats[0][0] : null;

  const profs = PROFESSIONS.map((p) => [p.id, scoreOf(title, body, PROFESSION_KW[p.id] ?? [])] as const)
    .filter(([, s]) => s >= MIN_SCORE)
    .sort((a, b) => b[1] - a[1]);
  // อาชีพที่สองต้องคะแนนใกล้เคียงอาชีพแรก ไม่อย่างนั้นเลือกอันเดียวพอ
  const professions = profs.filter(([, s]) => s >= profs[0][1] * 0.6).slice(0, MAX_PROFESSIONS).map(([id]) => id);
  if (!professions.length && category) professions.push(CATEGORY_PROFESSION[category]);

  return { category, professions, aiTag: (input.link && aiFromLink(input.link)) || aiFromText(`${title}\n${body}`) };
}

/** ช่องที่ผู้เขียนเลือกเองแล้ว ระบบจะไม่เปลี่ยนให้อีก */
export type Own = Partial<Record<"category" | "professions" | "aiTag" | "steps", boolean>>;
interface Fillable {
  type: string;
  title: string;
  body: string;
  link: string;
  category: string;
  professions: string[];
  aiTag: string;
  steps: string[];
}

/** เติมหมวดหมู่ อาชีพ AI และวิธีติดตั้งให้จากข้อความที่พิมพ์ ช่องที่ผู้เขียนเลือกเองแล้วไม่ถูกแตะ */
export function autoFill<T extends Fillable>(x: T, own: Own, last: { profession: string | null; ai: string }): T {
  const skill = x.type === "extension";
  const s = suggestDetails({ title: x.title, body: x.body, link: skill ? x.link : undefined });
  const typed = !!(x.title.trim() || x.body.trim());
  const aiTag = own.aiTag ? x.aiTag : (s.aiTag ?? last.ai);
  // Skill บน GitHub ติดตั้งแบบเดียวกันหมด ส่วนลิงก์อื่น (เช่น Skill ที่มีในตัว) ขั้นตอนต่างกัน จึงไม่เติมให้เอง
  const steps = /^https:\/\/(www\.)?github\.com\//i.test(x.link.trim()) ? INSTALL_STEPS[aiTag] : undefined;
  return {
    ...x,
    category: own.category ? x.category : (s.category ?? ""),
    professions: own.professions ? x.professions : s.professions.length ? s.professions : typed && last.profession ? [last.profession] : [],
    aiTag,
    steps: own.steps || !skill ? x.steps : (steps ?? []),
  };
}
