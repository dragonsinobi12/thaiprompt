/**
 * หมวด Prompt ตามอาชีพ — จุดเด่นของ ThaiPrompt
 * icon = ชื่อไอคอน lucide (ใช้แสดงเมื่อยังไม่มีรูปไอคอนจริง)
 * image = รูปไอคอนจริง (ถ้าวางไฟล์ไว้ที่ public/images/professions/<id>.png ระบบจะใช้แทนไอคอนอัตโนมัติ)
 */
export interface Profession {
  id: string;
  label: string;
  short: string;
  desc: string;
  icon: string;
  /** สีไล่ระดับของไอคอน [จาก, ถึง] */
  hue: [string, string];
  /** คำค้นที่เกี่ยวข้อง — ใช้แนะนำแท็กในช่องค้นหา */
  kw: string[];
}

export const PROFESSIONS: Profession[] = [
  { id: "student", label: "นักเรียน / นักศึกษา", short: "นักเรียน", desc: "สรุปบทเรียน ทำรายงาน เตรียมสอบ", icon: "GraduationCap", hue: ["#60A5FA", "#2563EB"], kw: ["สอบ", "รายงาน", "การบ้าน", "บทเรียน", "ติว"] },
  { id: "teacher", label: "ครู / อาจารย์", short: "ครู", desc: "แผนการสอน ข้อสอบ ใบงาน", icon: "School", hue: ["#34D399", "#059669"], kw: ["แผนการสอน", "ข้อสอบ", "ใบงาน", "นักเรียน", "รูบริก"] },
  { id: "office", label: "พนักงานออฟฟิศ", short: "ออฟฟิศ", desc: "อีเมล สรุปประชุม เอกสาร", icon: "Briefcase", hue: ["#A78BFA", "#7C3AED"], kw: ["อีเมล", "ประชุม", "เอกสาร", "สรุป", "รายงาน"] },
  { id: "marketer", label: "นักการตลาด", short: "การตลาด", desc: "แคมเปญ แคปชัน วิเคราะห์ลูกค้า", icon: "Megaphone", hue: ["#F472B6", "#DB2777"], kw: ["แคปชั่น", "แคปชัน", "โฆษณา", "แคมเปญ", "คอนเทนต์"] },
  { id: "seller", label: "แม่ค้าออนไลน์ / SME", short: "ขายของ", desc: "ภาพสินค้า โพสต์ขาย ตอบลูกค้า", icon: "Store", hue: ["#FBBF24", "#D97706"], kw: ["ขายของ", "สินค้า", "ร้าน", "ลูกค้า", "รีวิว"] },
  { id: "developer", label: "โปรแกรมเมอร์", short: "โค้ด", desc: "เขียน อธิบาย และรีวิวโค้ด", icon: "Code2", hue: ["#22D3EE", "#0891B2"], kw: ["โค้ด", "code", "bug", "บั๊ก", "api", "python", "react"] },
  { id: "designer", label: "นักออกแบบ / กราฟิก", short: "ออกแบบ", desc: "ภาพประกอบ โลโก้ มู้ดบอร์ด", icon: "Palette", hue: ["#FB7185", "#E11D48"], kw: ["รูป", "ภาพ", "วาด", "โลโก้", "ภาพประกอบ", "midjourney"] },
  { id: "creator", label: "คอนเทนต์ครีเอเตอร์", short: "ครีเอเตอร์", desc: "สคริปต์คลิป ไอเดียคอนเทนต์", icon: "Clapperboard", hue: ["#F97316", "#C2410C"], kw: ["คลิป", "สคริปต์", "tiktok", "youtube", "ไอเดีย"] },
  { id: "writer", label: "นักเขียน / นักแปล", short: "นักเขียน", desc: "เรียบเรียง ตรวจภาษา แปล", icon: "PenTool", hue: ["#C084FC", "#9333EA"], kw: ["แปล", "เขียน", "บทความ", "ภาษา", "เรียบเรียง"] },
  { id: "hr", label: "HR / สรรหาบุคลากร", short: "HR", desc: "ประกาศงาน คำถามสัมภาษณ์", icon: "Users", hue: ["#4ADE80", "#16A34A"], kw: ["สัมภาษณ์", "ประกาศงาน", "พนักงาน", "hr", "เรซูเม่"] },
  { id: "finance", label: "บัญชี / การเงิน", short: "การเงิน", desc: "สรุปงบ วิเคราะห์ตัวเลข", icon: "Calculator", hue: ["#2DD4BF", "#0D9488"], kw: ["บัญชี", "งบ", "การเงิน", "excel", "ภาษี"] },
  { id: "health", label: "บุคลากรสุขภาพ", short: "สุขภาพ", desc: "สื่อสุขศึกษา สรุปงานวิจัย", icon: "Stethoscope", hue: ["#F87171", "#DC2626"], kw: ["สุขภาพ", "ผู้ป่วย", "พยาบาล", "แพทย์", "สุขศึกษา"] },
  { id: "researcher", label: "นักวิจัย", short: "วิจัย", desc: "ทบทวนวรรณกรรม วางแผนวิจัย", icon: "FlaskConical", hue: ["#818CF8", "#4F46E5"], kw: ["วิจัย", "วรรณกรรม", "บทคัดย่อ", "อ้างอิง", "แบบสอบถาม"] },
  { id: "founder", label: "เจ้าของธุรกิจ / ผู้บริหาร", short: "ธุรกิจ", desc: "แผนธุรกิจ วิเคราะห์คู่แข่ง", icon: "Rocket", hue: ["#FACC15", "#CA8A04"], kw: ["ธุรกิจ", "แผน", "คู่แข่ง", "swot", "สตาร์ทอัพ"] },
  { id: "legal", label: "นักกฎหมาย / ทนายความ", short: "กฎหมาย", desc: "สรุปสัญญา ลำดับข้อเท็จจริง", icon: "Scale", hue: ["#A3A3F5", "#4338CA"], kw: ["กฎหมาย", "สัญญา", "ทนาย", "คดี", "ข้อพิพาท"] },
  { id: "government", label: "ข้าราชการ / งานราชการ", short: "ราชการ", desc: "หนังสือราชการ บันทึกข้อความ", icon: "Landmark", hue: ["#FDBA74", "#B45309"], kw: ["หนังสือราชการ", "บันทึกข้อความ", "ราชการ", "โครงการ", "สารบรรณ"] },
  { id: "photographer", label: "ช่างภาพ / วิดีโอ", short: "ช่างภาพ", desc: "แต่งภาพ แนวคิดการถ่าย", icon: "Camera", hue: ["#94A3B8", "#475569"], kw: ["ถ่ายภาพ", "แต่งภาพ", "วิดีโอ", "มุมกล้อง", "แสง"] },
];

export const PROFESSION_IDS = PROFESSIONS.map((p) => p.id);
export const professionById = (id?: string | null) => PROFESSIONS.find((p) => p.id === id);
