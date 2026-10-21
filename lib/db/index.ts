/**
 * ตัวเชื่อมฐานข้อมูล
 * - มี DATABASE_URL (Neon / PostgreSQL ใดก็ได้) → ใช้ postgres-js ผ่าน connection pooler
 * - ไม่มี DATABASE_URL ระหว่างพัฒนา/ทดสอบ → ใช้ PGlite (PostgreSQL ที่รันในเครื่อง ไม่ต้องติดตั้ง)
 * - production ที่ไม่มี DATABASE_URL จะหยุดพร้อมข้อความชัดเจน
 */
import { drizzle as drizzlePg, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import path from "node:path";
import * as schema from "./schema";

export type DB = PostgresJsDatabase<typeof schema>;

type G = typeof globalThis & { __tpDb?: Promise<DB>; __tpSql?: postgres.Sql };
const g = globalThis as G;

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

async function create(): Promise<DB> {
  const url = databaseUrl();
  if (url) {
    const client = postgres(url, {
      // serverless: เปิดน้อย ปิดเร็ว และปิด prepared statement เพื่อให้ทำงานกับ pgbouncer ของ Neon ได้
      max: Number(process.env.DB_POOL_MAX || 3),
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require",
      onnotice: () => {},
    });
    g.__tpSql = client;
    return drizzlePg(client, { schema });
  }
  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_PGLITE) {
    throw new Error("DATABASE_URL is not set — เชื่อม Neon ใน Vercel (Storage → Neon) หรือใส่ค่า DATABASE_URL");
  }
  return createPglite(process.env.PGLITE_DIR ?? ".pglite");
}

/** PGlite สำหรับพัฒนาในเครื่องและ unit test ("memory://" = ไม่บันทึกลงดิสก์) */
export async function createPglite(dataDir: string): Promise<DB> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { pg_trgm } = await import("@electric-sql/pglite/contrib/pg_trgm");
  const client = new PGlite({ ...(dataDir === "memory://" ? {} : { dataDir }), extensions: { pg_trgm } });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: migrationsDir() });
  const { syncOfficialContent } = await import("./sync");
  await syncOfficialContent(db as unknown as DB);
  return db as unknown as DB;
}

export function migrationsDir() {
  return path.join(process.cwd(), "drizzle");
}

export function getDb(): Promise<DB> {
  if (!g.__tpDb) {
    g.__tpDb = create().catch((e) => {
      g.__tpDb = undefined;
      throw e;
    });
  }
  return g.__tpDb;
}

/** ใช้ใน test เพื่อแทนที่ฐานข้อมูลด้วย PGlite ในหน่วยความจำ */
export function setDbForTests(db: DB) {
  g.__tpDb = Promise.resolve(db);
}

export { schema };

/** ผลลัพธ์ของ db.execute ต่างกันระหว่าง postgres-js (array) กับ PGlite ({ rows }) — แปลงให้เป็น array เสมอ */
export function rowsOf<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  const r = (result as { rows?: T[] } | null)?.rows;
  return Array.isArray(r) ? r : [];
}
