/**
 * npm run db:migrate  (และถูกเรียกอัตโนมัติก่อน next build)
 * - ใช้ไฟล์ SQL ใน /drizzle กับฐานข้อมูลใน DATABASE_URL
 * - จากนั้นซิงก์เนื้อหาทางการ (โพสต์ตั้งต้น + รางวัล)
 * - ไม่มี DATABASE_URL → ข้าม (เช่น build เพื่อทดสอบในเครื่อง)
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../lib/db/schema";
import { syncOfficialContent } from "../lib/db/sync";
import type { DB } from "../lib/db";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    console.log("[migrate] ไม่พบ DATABASE_URL — ข้ามการ migrate (ใช้ PGlite ในเครื่องแทนตอน npm run dev)");
    return;
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require", onnotice: () => {} });
  const db = drizzle(sql, { schema }) as unknown as DB;
  console.log("[migrate] applying migrations…");
  await migrate(db, { migrationsFolder: "drizzle" });
  await syncOfficialContent(db, { log: (s) => console.log("[migrate]", s) });
  await sql.end();
  console.log("[migrate] done");
}

main().catch((e) => {
  console.error("[migrate] failed:", e);
  process.exit(1);
});
