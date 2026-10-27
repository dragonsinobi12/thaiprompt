import { api, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { runMaintenance } from "@/lib/server/maintenance";

/** ผู้ดูแลกดรันงานบำรุงรักษาเองได้ (ปกติ Vercel Cron รันให้วันละครั้ง) */
export const POST = api(async () => {
  const admin = await requireAdmin();
  await limitOrThrow(`maint:${admin.id}`, 10, 3600);
  return json({ ok: true, ...(await runMaintenance()) });
});
