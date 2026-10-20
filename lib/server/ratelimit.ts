import "server-only";
import { sql } from "drizzle-orm";
import { getDb, rowsOf } from "@/lib/db";
import { ApiError } from "./http";

/**
 * Fixed-window rate limit ที่เก็บในฐานข้อมูล (ทำงานถูกต้องแม้ Vercel เปิดหลาย instance)
 * ใช้คำสั่ง INSERT ... ON CONFLICT ครั้งเดียวต่อการตรวจ จึงเป็น atomic
 */
export async function hit(key: string, limit: number, windowSec: number): Promise<{ ok: boolean; count: number }> {
  const db = await getDb();
  const rows = await db.execute(sql`
    insert into rate_limits (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then now() else rate_limits.window_start end
    returning count
  `);
  const count = Number(rowsOf<{ count: number }>(rows)[0]?.count ?? 1);
  return { ok: count <= limit, count };
}

export async function limitOrThrow(key: string, limit: number, windowSec: number, message?: string) {
  const r = await hit(key, limit, windowSec);
  if (!r.ok) {
    throw new ApiError(429, "rate_limited", message ?? "ทำรายการถี่เกินไป กรุณารอสักครู่แล้วลองใหม่", {
      retryAfter: windowSec,
    });
  }
}

/** ล้างแถวที่หมดอายุ (เรียกเป็นครั้งคราวจาก cron / admin) */
export async function sweepRateLimits() {
  const db = await getDb();
  await db.execute(sql`delete from rate_limits where window_start < now() - interval '2 days'`);
}
