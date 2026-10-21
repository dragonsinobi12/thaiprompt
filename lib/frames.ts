/**
 * กรอบรูปโปรไฟล์ (ได้จากระบบ Reward) — id ตรงกับ id ของรางวัลในตาราง rewards
 * เพิ่มกรอบใหม่: เพิ่มรางวัลที่ขึ้นต้นด้วย "frame-" ใน scripts/seed-data.ts แล้วเพิ่มรูปแบบที่นี่
 */
export interface FrameStyle {
  label: string;
  /** สีของวงกรอบ (CSS background) */
  ring: string;
  /** สีพื้นของเหรียญเล็กมุมขวาล่าง */
  badge: string;
  emblem: "sprout" | "award" | "crown";
}

export const FRAMES: Record<string, FrameStyle> = {
  "frame-sprout": {
    label: "ต้นกล้า",
    ring: "conic-gradient(from 210deg, #bbf7d0, #22c55e, #15803d, #86efac, #bbf7d0)",
    badge: "#16a34a",
    emblem: "sprout",
  },
};

export const frameFor = (id?: string | null) => (id ? FRAMES[id] : undefined);
