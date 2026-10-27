import "server-only";
import { sql } from "drizzle-orm";
import { getDb, rowsOf } from "@/lib/db";

/**
 * งานบำรุงรักษาตามรอบ (เรียกจาก Vercel Cron วันละครั้ง ที่ /api/cron/maintenance หรือผู้ดูแลกดเองใน /admin)
 * 1) ล้างแถว rate_limits ที่หมดอายุ (ตัวนับวิว/คัดลอก/จำกัดอัตรา ที่เกิน 2 วัน)
 * 2) ลบรูปที่อัปโหลดแล้วไม่ได้ผูกกับโพสต์ใดเกิน 24 ชั่วโมง (ทั้งแถวในฐานข้อมูลและไฟล์ใน Vercel Blob)
 * 3) ลบบันทึกข้อผิดพลาดที่แก้แล้วและเก่ากว่า 30 วัน
 */
export interface MaintenanceResult {
  rateLimitsDeleted: number;
  orphanUploadsDeleted: number;
  blobFilesDeleted: number;
  errorEventsPruned: number;
  ms: number;
}

const ORPHAN_BATCH = 200;

export async function runMaintenance(): Promise<MaintenanceResult> {
  const t0 = Date.now();
  const db = await getDb();

  const rl = rowsOf<{ n: number }>(
    await db.execute(sql`with d as (delete from rate_limits where window_start < now() - interval '2 days' returning 1) select count(*)::int as n from d`),
  );

  // รูปกำพร้า: ไม่มีโพสต์ใดอ้างถึง URL นี้ และอัปโหลดมานานกว่า 24 ชม. (ให้เวลาผู้ใช้กรอกโพสต์ให้เสร็จ)
  const orphans = rowsOf<{ id: string; url: string }>(
    await db.execute(sql`
      select u.id, u.url from uploads u
      where u.created_at < now() - interval '24 hours'
        and not exists (select 1 from posts p where p.image_url = u.url)
      order by u.created_at
      limit ${ORPHAN_BATCH}`),
  );

  let blobFilesDeleted = 0;
  const blobUrls = orphans.map((o) => o.url).filter((u) => /^https:\/\//.test(u));
  if (blobUrls.length && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { del } = await import("@vercel/blob");
      await del(blobUrls);
      blobFilesDeleted = blobUrls.length;
    } catch (e) {
      // ลบไฟล์ไม่สำเร็จ → เก็บแถวไว้ให้รอบถัดไปลองใหม่
      console.error("[maintenance] blob delete failed", e);
      const keep = new Set(blobUrls);
      orphans.splice(0, orphans.length, ...orphans.filter((o) => !keep.has(o.url)));
    }
  }
  let orphanUploadsDeleted = 0;
  if (orphans.length) {
    const ids = orphans.map((o) => o.id);
    const r = rowsOf<{ n: number }>(
      await db.execute(sql`with d as (delete from uploads where id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)}) returning 1) select count(*)::int as n from d`),
    );
    orphanUploadsDeleted = Number(r[0]?.n ?? 0);
  }

  const ev = rowsOf<{ n: number }>(
    await db.execute(sql`with d as (delete from error_events where resolved and last_seen < now() - interval '30 days' returning 1) select count(*)::int as n from d`),
  );

  return {
    rateLimitsDeleted: Number(rl[0]?.n ?? 0),
    orphanUploadsDeleted,
    blobFilesDeleted,
    errorEventsPruned: Number(ev[0]?.n ?? 0),
    ms: Date.now() - t0,
  };
}
