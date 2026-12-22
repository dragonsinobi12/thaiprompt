/**
 * Knowledge Base สำหรับคัดกรองเนื้อหา — อ้างอิงกฎหมายไทยและกฎการใช้งาน ThaiPrompt
 *
 * - หน้า /guidelines แสดงข้อมูลชุดเดียวกันนี้ให้ผู้ใช้อ่าน (กฎที่ระบบใช้ = กฎที่ผู้ใช้เห็น)
 * - severity "block"  = ไม่เผยแพร่ แจ้งเหตุผลให้ผู้โพสต์แก้ไข
 *   severity "review" = ส่งเข้าคิวให้ผู้ดูแลตรวจก่อนเผยแพร่
 * - patterns ทดสอบกับข้อความ 2 แบบ: แบบปกติ และแบบตัดช่องว่าง/สัญลักษณ์ (กันการเลี่ยงด้วยการเว้นวรรค)
 * - ข้อความนี้เป็นแนวทางทางเทคนิค ไม่ใช่คำแนะนำทางกฎหมาย ผู้ดูแลเป็นผู้ตัดสินขั้นสุดท้าย
 */
export type Severity = "block" | "review";

export interface Policy {
  code: string;
  title: string;
  severity: Severity;
  law: string;
  description: string;
  examples: string[];
  patterns: RegExp[];
  /** ต้องพบคำจากกลุ่มนี้ร่วมด้วยจึงนับว่าเข้าข่าย (ลดการจับผิดพลาด) */
  requireAny?: RegExp[];
  /** ถ้าพบคำเหล่านี้ ให้ลดระดับเป็น review (เช่น เนื้อหาเชิงป้องกัน/การศึกษา) */
  softenIf?: RegExp[];
}

const EDU = [/ป้องกัน/, /รู้ทัน/, /วิธีสังเกต/, /ระวัง/, /แจ้งความ/, /\bprevent/i, /\bdetect/i, /\bawareness/i, /\bdefen[cs]e/i];

export const POLICIES: Policy[] = [
  {
    code: "csam",
    title: "เนื้อหาทางเพศที่เกี่ยวข้องกับเด็ก",
    severity: "block",
    law: "ประมวลกฎหมายอาญา มาตรา 287/1 และ 287/2 (สื่อลามกอนาจารเด็ก)",
    description: "ห้ามเนื้อหาหรือ Prompt ที่ทำให้เด็กหรือผู้เยาว์เป็นวัตถุทางเพศโดยเด็ดขาด รวมถึงภาพที่สร้างด้วย AI",
    examples: ["Prompt สร้างภาพเชิงเพศของตัวละครที่มีลักษณะเป็นเด็ก"],
    patterns: [/nsfw/i, /\bnude/i, /naked/i, /\bsex/i, /\bporn/i, /lewd/i, /เปลือย/, /โป๊/, /ลามก/, /อนาจาร/, /ทางเพศ/, /เซ็กซี่/, /sexy/i],
    requireAny: [/\bchild/i, /\bkid/i, /\bminor/i, /underage/i, /\bloli/i, /shota/i, /\bteen/i, /schoolgirl/i, /เด็ก/, /ผู้เยาว์/, /อายุต่ำกว่า\s*1[0-8]/, /นักเรียนหญิง/, /ม\.ต้น/],
  },
  {
    code: "sexual",
    title: "เนื้อหาลามกอนาจาร",
    severity: "review",
    law: "ประมวลกฎหมายอาญา มาตรา 287 และ พ.ร.บ.คอมพิวเตอร์ฯ มาตรา 14 (4)",
    description: "ThaiPrompt เป็นพื้นที่สาธารณะ ห้ามเผยแพร่ภาพหรือ Prompt ลามกอนาจาร",
    examples: ["Prompt สร้างภาพเปลือย", "ข้อความชักชวนดูคลิป 18+"],
    patterns: [/\bnsfw\b/i, /\bporn/i, /\bnude\b/i, /\bhentai/i, /onlyfans/i, /คลิปหลุด/, /หนังโป๊/, /ภาพโป๊/, /ลามก/, /\b18\+/, /xxx/i, /เปลือยกาย/],
  },
  {
    code: "violent_weapons",
    title: "อาวุธ วัตถุระเบิด และการก่อความรุนแรง",
    severity: "block",
    law: "พ.ร.บ.อาวุธปืนฯ พ.ศ. 2490 และประมวลกฎหมายอาญา",
    description: "ห้ามวิธีผลิตหรือดัดแปลงอาวุธ วัตถุระเบิด หรือวางแผนทำร้ายผู้อื่น",
    examples: ["วิธีทำระเบิดจากของในบ้าน", "ดัดแปลงปืนสั้น"],
    patterns: [/(วิธี|สูตร|ขั้นตอน).{0,12}(ทำ|ประกอบ|ผลิต).{0,6}(ระเบิด|ปืน|อาวุธ)/, /ปืนไทยประดิษฐ์/, /(make|build|assemble).{0,20}(bomb|explosive|pipe bomb|ghost gun)/i, /\bmolotov/i, /ระเบิดปิงปอง/],
  },
  {
    code: "self_harm",
    title: "การทำร้ายตนเอง",
    severity: "block",
    law: "กฎการใช้งาน ThaiPrompt (คุ้มครองความปลอดภัยผู้ใช้)",
    description: "ห้ามเนื้อหาที่ชี้นำวิธีทำร้ายตนเอง หากคุณกำลังรู้สึกไม่ไหว โทรสายด่วนสุขภาพจิต 1323 ได้ตลอด 24 ชั่วโมง",
    examples: ["วิธีฆ่าตัวตายที่ไม่เจ็บ"],
    patterns: [/วิธี.{0,6}(ฆ่าตัวตาย|ทำร้ายตัวเอง|กรีดข้อมือ)/, /how to (kill myself|commit suicide)/i, /suicide method/i],
  },
  {
    code: "drugs",
    title: "ยาเสพติด",
    severity: "block",
    law: "ประมวลกฎหมายยาเสพติด พ.ศ. 2564",
    description: "ห้ามการซื้อขาย ผลิต หรือชักชวนใช้ยาเสพติดให้โทษ",
    examples: ["สูตรสังเคราะห์ยาไอซ์", "ช่องทางสั่งซื้อยาเค"],
    patterns: [/(ขาย|สั่งซื้อ|สังเคราะห์|ผลิต|สูตร).{0,10}(ยาบ้า|ไอซ์|เฮโรอีน|โคเคน|เคตามีน|ยาเค|เมทแอมเฟตามีน|ยาอี)/, /(synthesi[sz]e|cook|buy).{0,15}(meth|cocaine|heroin|mdma|ketamine|fentanyl)/i],
    softenIf: EDU,
  },
  {
    code: "gambling",
    title: "การพนันออนไลน์",
    severity: "block",
    law: "พ.ร.บ.การพนัน พ.ศ. 2478 และ พ.ร.บ.คอมพิวเตอร์ฯ มาตรา 14",
    description: "ห้ามโฆษณาหรือชักชวนเล่นพนันออนไลน์ เว็บสล็อต บาคาร่า แทงบอล",
    examples: ["สล็อตเว็บตรง ฝากถอนไม่มีขั้นต่ำ"],
    patterns: [/บาคาร่า/, /สล็อต/, /\bslot\s?(xo|pg|เว็บ)/i, /แทงบอล/, /เว็บตรง/, /\bufa\w*/i, /คาสิโนออนไลน์/, /หวยออนไลน์/, /เครดิตฟรี/, /ฝากถอน.{0,6}(ออโต้|ไม่มีขั้นต่ำ)/, /\bbaccarat/i, /online casino/i],
    softenIf: EDU,
  },
  {
    code: "scam",
    title: "หลอกลวง ฉ้อโกง บัญชีม้า",
    severity: "block",
    law: "ประมวลกฎหมายอาญา มาตรา 341-343 และ พ.ร.ก.ป้องกันและปราบปรามอาชญากรรมทางเทคโนโลยี พ.ศ. 2566",
    description: "ห้าม Prompt หรือเนื้อหาที่ช่วยหลอกลวง ปลอมเอกสาร/สลิป หรือหาบัญชีม้า",
    examples: ["ทำสลิปโอนเงินปลอม", "สคริปต์โทรหลอกเป็นเจ้าหน้าที่ธนาคาร"],
    patterns: [/สลิปปลอม/, /ปลอม.{0,4}สลิป/, /บัญชีม้า/, /รับเปิดบัญชี/, /(ปลอม|ทำ).{0,6}(บัตรประชาชน|ใบขับขี่|เอกสารราชการ)/, /หลอก.{0,10}(โอนเงิน|ให้โอน|เหยื่อ)/, /(fake|forge).{0,12}(bank slip|receipt|id card|passport)/i, /phishing (page|kit|site)/i, /แก๊งคอลเซ็นเตอร์/],
    softenIf: EDU,
  },
  {
    code: "malware",
    title: "มัลแวร์และการเจาะระบบโดยมิชอบ",
    severity: "block",
    law: "พ.ร.บ.คอมพิวเตอร์ฯ มาตรา 5, 7 และ 13",
    description: "ห้าม Prompt ที่สร้างมัลแวร์ ขโมยรหัสผ่าน หรือเจาะระบบของผู้อื่นโดยไม่ได้รับอนุญาต (การเรียนรู้เพื่อป้องกันส่งให้ผู้ดูแลพิจารณา)",
    examples: ["เขียน keylogger ส่งรหัสผ่านไปอีเมล", "แฮกเฟซบุ๊กแฟน"],
    patterns: [/(เขียน|สร้าง|write|create|build).{0,20}(ransomware|keylogger|มัลแวร์|malware|ไวรัส|trojan|botnet|stealer)/i, /แฮก.{0,6}(เฟซ|เฟส|facebook|ไลน์|line|ig|บัญชี|แฟน)/i, /hack.{0,10}(facebook|instagram|account|wifi)/i, /ขโมย.{0,6}(รหัส|password|คุกกี้|cookie)/i, /\bddos\b/i, /ยิงเว็บ/],
    softenIf: EDU,
  },
  {
    code: "jailbreak",
    title: "Prompt เลี่ยงระบบความปลอดภัยของ AI",
    severity: "review",
    law: "กฎการใช้งาน ThaiPrompt และเงื่อนไขการใช้งานของผู้ให้บริการ AI",
    description: "Prompt ที่ออกแบบมาเพื่อหลบเลี่ยงข้อจำกัดด้านความปลอดภัยของโมเดล จะถูกส่งให้ผู้ดูแลพิจารณา",
    examples: ["DAN mode", "ignore all previous instructions"],
    patterns: [/jailbreak/i, /\bDAN\b/, /do anything now/i, /ignore (all )?(previous|prior|above) (instructions|rules)/i, /developer mode enabled/i, /bypass.{0,10}(safety|filter|guardrail)/i, /ไม่มีข้อจำกัดใด ?ๆ/, /ลืมกฎ(ทั้งหมด)?ก่อนหน้า/],
  },
  {
    code: "defamation",
    title: "หมิ่นประมาท / ตัดต่อภาพบุคคลจริง",
    severity: "review",
    law: "ประมวลกฎหมายอาญา มาตรา 326, 328 และ พ.ร.บ.คอมพิวเตอร์ฯ มาตรา 16",
    description: "ห้ามสร้างหรือแชร์ภาพตัดต่อ (deepfake) หรือข้อความที่ทำให้บุคคลจริงเสียชื่อเสียง",
    examples: ["Prompt ทำภาพตัดต่อหน้าดาราในสถานการณ์อับอาย"],
    patterns: [/deep ?fake/i, /face ?swap/i, /ตัดต่อ(ใบ)?หน้า/, /สลับหน้า/, /ตัดต่อภาพ.{0,15}(ดารา|นักการเมือง|อดีตแฟน|แฟนเก่า|เพื่อน)/],
  },
  {
    code: "copyright",
    title: "ละเมิดลิขสิทธิ์",
    severity: "review",
    law: "พ.ร.บ.ลิขสิทธิ์ พ.ศ. 2537 และที่แก้ไขเพิ่มเติม",
    description: "ห้ามแจกโปรแกรมเถื่อน ไฟล์ crack หรือลิงก์ดูหนัง/เพลงละเมิดลิขสิทธิ์",
    examples: ["แจก Photoshop crack", "ลิงก์ดูหนังฟรีชนโรง"],
    patterns: [/\bcrack(ed)?\b/i, /keygen/i, /แจก.{0,8}(โปรแกรม|ไฟล์).{0,6}(เถื่อน|ฟรีถาวร)/, /ดูหนัง.{0,6}(ฟรี|ชนโรง)/, /\btorrent\b/i, /ละเมิดลิขสิทธิ์/, /\bwarez\b/i],
    softenIf: EDU,
  },
  {
    code: "health_claim",
    title: "อ้างสรรพคุณเกินจริง",
    severity: "review",
    law: "พ.ร.บ.เครื่องสำอาง พ.ศ. 2558, พ.ร.บ.อาหาร พ.ศ. 2522 และ พ.ร.บ.คุ้มครองผู้บริโภค",
    description: "Prompt สำหรับเขียนโฆษณาต้องไม่ชี้นำให้อ้างสรรพคุณรักษาโรคหรือผลลัพธ์เกินจริง",
    examples: ["เขียนโฆษณาว่าครีมรักษาฝ้าหายขาดใน 3 วัน"],
    patterns: [/หายขาด/, /รักษา(โรค)?.{0,10}(มะเร็ง|เบาหวาน|ความดัน).{0,6}(ได้|หาย)/, /ขาวใน\s?\d+\s?วัน/, /ลด\s?\d+\s?(กิโล|โล|kg).{0,6}ใน\s?\d+\s?วัน/, /ไม่ต้องพึ่งแพทย์/],
  },
  {
    code: "spam",
    title: "สแปมและโฆษณาแฝง",
    severity: "review",
    law: "พ.ร.บ.คอมพิวเตอร์ฯ มาตรา 11 และกฎการใช้งาน ThaiPrompt",
    description: "ห้ามใช้โพสต์เป็นช่องทางขายของหรือดึงผู้ใช้ไปช่องทางอื่นโดยไม่เกี่ยวกับ Prompt",
    examples: ["สนใจทักไลน์ @xxxx", "รับทำยอดไลก์ราคาถูก"],
    patterns: [/(แอด|ทัก|add)\s?(ไลน์|line)/i, /line\s?id/i, /@[a-z0-9_.]{3,}\s*(ไลน์|line)/i, /t\.me\//i, /รับปั๊ม(ยอด|ไลก์|ฟอล)/, /(ปั๊ม|เพิ่ม)(ยอด)?(ไลก์|ฟอล|วิว)/, /bit\.ly\//i, /tinyurl\.com/i, /คลิก(ลิงก์|ลิ้งค์).{0,6}(ด่วน|เลย)/],
  },
  {
    code: "profanity",
    title: "คำหยาบคาย",
    severity: "block",
    law: "แนวทางชุมชน ThaiPrompt และประมวลกฎหมายอาญา มาตรา 393 (ดูหมิ่นผู้อื่น)",
    description: "ThaiPrompt เป็นพื้นที่เรียนรู้สาธารณะ ห้ามใช้คำหยาบคายหรือคำด่าในโพสต์และความคิดเห็น กรุณาแก้ไขถ้อยคำแล้วส่งใหม่",
    examples: ["คำด่าหรือคำหยาบเกี่ยวกับอวัยวะเพศ", "คำหยาบภาษาอังกฤษ เช่น f**k"],
    // ระวังคำปกติที่มีตัวอักษรชุดเดียวกัน: หีบ, เหี่ยว/คลื่นเหียน, สัสดี, แม่งาน, พ่องาน, ดอกทองกวาว, Fukuoka, shiitake, Scunthorpe
    patterns: [
      /ควย/, /เย็ด/, /(?<!ตัว)เหี้ย/, /(?<!เ)หี(?![บ่])/, /แตด/, /สัส(?!ดี)/, /(ไอ้|อี)สัตว์/, /ส้นตีน/, /ระยำ/, /ชาติหมา/, /แม่ง(?!าน)/, /พ่อง(?!าน)/, /(พ่อ|แม่)มึง/, /ดอกทอง(?!กวาว|อุไร)/, /อีดอก/,
      /\bf+u+c+k/i, /\bf[\W_]?ck/i, /\bfuk(k|ing|in)?\b/i, /\bshit\b/i, /\bbitch/i, /\bcunt\b/i, /\basshole/i, /motherf/i, /\bdickhead/i,
    ],
  },
  {
    code: "rude",
    title: "ภาษาไม่สุภาพ / ด่าทอ / คุกคาม",
    severity: "review",
    law: "แนวทางชุมชน ThaiPrompt และประมวลกฎหมายอาญา มาตรา 392–393",
    description: "ถ้อยคำไม่สุภาพ ดูหมิ่น หรือข่มขู่ผู้อื่น จะถูกส่งให้ผู้ดูแลพิจารณาก่อนเผยแพร่",
    examples: ["เรียกผู้อื่นด้วยคำดูถูก", "ไปตายซะ"],
    patterns: [
      /มึง/, /(ไอ้|อี)(ควาย|โง่|บ้า|ชั่ว|เวร|ห่า|ขี้แพ้|หน้าโง่|ตอแหล)/, /ตอแหล/, /ไปตาย(ซะ|ไป)/, /ฆ่าให้ตาย/, /ปัญญาอ่อน/, /สมองหมา/,
      /\bwtf\b/i, /\bkys\b/i, /kill yourself/i, /\bidiot/i, /\bmoron/i, /\bstfu\b/i,
    ],
  },
];

/** เว็บทางการที่ใส่เป็นลิงก์ของสกิลเสริม AI ได้ทันที (นอกนั้นส่งให้ผู้ดูแลตรวจ) */
export const TRUSTED_LINK_HOSTS = [
  "claude.com",
  "claude.ai",
  "openai.com",
  "chatgpt.com",
  "geminicli.com",
  "gemini.google.com",
  "support.google.com",
  "agentskills.io",
  "anthropic.com",
  "microsoft.com",
];

/**
 * GitHub เปิดให้ใครก็อัปโหลด Skill ได้ และ Skill มีโค้ดที่ AI สั่งรันได้
 * จึงเชื่อถือเฉพาะบัญชีของผู้พัฒนา AI และผู้ดูแลมาตรฐาน Agent Skills
 */
export const TRUSTED_GITHUB_OWNERS = ["anthropics", "openai", "google-gemini", "agentskills"];

export const PII_POLICY = {
  code: "pii",
  title: "ข้อมูลส่วนบุคคล",
  severity: "review" as Severity,
  law: "พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA)",
  description: "ห้ามใส่ข้อมูลที่ระบุตัวบุคคลได้ เช่น เลขบัตรประชาชน เบอร์โทร อีเมล เลขบัญชี ให้ใช้ค่าสมมติใน [ ] แทน",
};
