/**
 * ขั้นตอนติดตั้งสกิลที่คัดลอกมาจากที่อื่น แยกตาม AI — ใช้เติมให้ในหน้าสร้างโพสต์ ผู้เขียนแก้ต่อได้
 * ชื่อเมนูอ้างอิงคู่มือทางการชุดเดียวกับโพสต์ k5–k7 ใน scripts/seed-data.ts (ตรวจเมื่อ 22 ธ.ค. 2026)
 * ถ้าคู่มือเปลี่ยน ให้แก้ทั้งสองที่ (มี unit test เทียบชื่อเมนูให้)
 */
export const INSTALL_STEPS: Record<string, string[]> = {
  Claude: [
    "เปิด Code execution and file creation ใน Settings > Capabilities",
    "ดาวน์โหลดโฟลเดอร์ Skill จากลิงก์ อ่านไฟล์ SKILL.md แล้วบีบอัดทั้งโฟลเดอร์เป็น .zip",
    "เปิด claude.ai/plugins กด Add > Upload plugin แล้วเลือกไฟล์ .zip",
    "เปิดแชตใหม่ แล้วลองสั่งงานที่ตรงกับ Skill",
  ],
  ChatGPT: [
    "ดาวน์โหลดไฟล์ Skill จากลิงก์ แล้วเปิดอ่านก่อนติดตั้ง",
    "เปิด ChatGPT แล้วเลือก Plugins ที่แถบข้าง",
    "เลือกแท็บ Skills แล้วกด Add จากนั้นเลือก Upload from your computer",
    "กดติดตั้ง แล้วลองสั่งงานที่ตรงกับ Skill",
  ],
  Gemini: [
    "ติดตั้ง Gemini CLI แล้วเข้าสู่ระบบให้เรียบร้อย",
    "เปิดอ่าน SKILL.md และสคริปต์ใน GitHub ของ Skill ก่อน",
    "รันคำสั่ง gemini skills install ตามด้วยลิงก์ GitHub",
    "เปิด Gemini CLI แล้วพิมพ์ /skills list เพื่อตรวจว่าติดตั้งแล้ว",
  ],
};
