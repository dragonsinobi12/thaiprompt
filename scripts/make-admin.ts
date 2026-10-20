/**
 * ตั้งผู้ใช้เป็นผู้ดูแลระบบ:  npm run make-admin -- <ชื่อผู้ใช้ (handle)>
 * ต้องตั้ง DATABASE_URL ให้ชี้ไปที่ฐานข้อมูลเดียวกับเว็บ (เช่นคัดลอกจาก Vercel → Settings → Environment Variables)
 */
import { eq } from "drizzle-orm";
import { getDb } from "../lib/db";
import { users } from "../lib/db/schema";

async function main() {
  const handle = process.argv[2]?.replace(/^@/, "").toLowerCase();
  if (!handle) {
    console.log("วิธีใช้: npm run make-admin -- <handle>   (ดู handle ได้ที่หน้าโปรไฟล์ เช่น /u/uab12cd3)");
    process.exit(1);
  }
  const db = await getDb();
  const r = await db.update(users).set({ role: "admin" }).where(eq(users.handle, handle)).returning({ id: users.id, name: users.name });
  if (!r.length) {
    console.log(`ไม่พบผู้ใช้ @${handle} — ต้องล็อกอินเว็บอย่างน้อย 1 ครั้งก่อน`);
    process.exit(1);
  }
  console.log(`✓ ตั้ง ${r[0].name} (@${handle}) เป็นผู้ดูแลแล้ว — ออกจากระบบแล้วเข้าใหม่ 1 ครั้ง`);
  process.exit(0);
}
main();
