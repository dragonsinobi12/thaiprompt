/**
 * ภาพประกอบประจำหมวด — ใช้อัตโนมัติเมื่อผู้โพสต์ไม่ได้แนบรูปผลลัพธ์
 *
 * ชั้นที่ 1 (มีอยู่แล้ว): ภาพประกอบที่วาดจากโค้ด (components/category-art.tsx) ไม่ต้องมีไฟล์รูป
 * ชั้นที่ 2 (ไม่บังคับ): วางรูปที่ public/images/categories/<slug>.webp แล้วเพิ่มใน CATEGORY_IMAGES ด้านล่าง
 *                     ระบบจะใช้รูปนั้นแทนภาพที่วาดจากโค้ด (ดู Prompt สร้างรูปใน docs/IMAGE_PROMPTS.md หัวข้อ E)
 */
export interface CategoryArt {
  slug: string;
  hue: [string, string];
  /** ไอคอนหลักกลางภาพ + ไอคอนรองที่ลอยรอบ ๆ (ชื่อไอคอน lucide) */
  main: string;
  extras: [string, string, string];
}

export const CATEGORY_ART: Record<string, CategoryArt> = {
  "งาน/เอกสาร": { slug: "docs", hue: ["#7C3AED", "#2563EB"], main: "FileText", extras: ["Mail", "CalendarCheck", "ClipboardCheck"] },
  การตลาด: { slug: "marketing", hue: ["#DB2777", "#F97316"], main: "Megaphone", extras: ["Heart", "TrendingUp", "Hash"] },
  เขียนโค้ด: { slug: "code", hue: ["#0891B2", "#059669"], main: "Code2", extras: ["Terminal", "Bug", "Braces"] },
  รูปภาพ: { slug: "image", hue: ["#E11D48", "#9333EA"], main: "Image", extras: ["Palette", "Brush", "Sparkles"] },
  การเรียน: { slug: "learning", hue: ["#2563EB", "#0EA5E9"], main: "BookOpen", extras: ["GraduationCap", "Lightbulb", "PencilLine"] },
  แปลภาษา: { slug: "translate", hue: ["#9333EA", "#DB2777"], main: "Languages", extras: ["MessageCircle", "Globe", "BookA"] },
  "วิดีโอ/คอนเทนต์": { slug: "video", hue: ["#EA580C", "#DC2626"], main: "Clapperboard", extras: ["Play", "Mic", "Film"] },
  ธุรกิจ: { slug: "business", hue: ["#CA8A04", "#16A34A"], main: "ChartLine", extras: ["Coins", "Target", "Handshake"] },
};

export const DEFAULT_ART: CategoryArt = { slug: "general", hue: ["#059669", "#0891B2"], main: "Sparkles", extras: ["MessageSquare", "Wand2", "Bot"] };

export const artFor = (cat: string) => CATEGORY_ART[cat] ?? DEFAULT_ART;

/** รูปประจำหมวดแบบกำหนดเอง เช่น  docs: "/images/categories/docs.webp", */
export const CATEGORY_IMAGES: Record<string, string> = {};
