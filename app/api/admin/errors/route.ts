import { api, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { errorSummary, listErrors } from "@/lib/server/monitor";

/** รายการข้อผิดพลาดของระบบ (?all=1 รวมที่แก้แล้ว) */
export const GET = api(async (req) => {
  await requireAdmin();
  const all = req.nextUrl.searchParams.get("all") === "1";
  const [items, summary] = await Promise.all([listErrors({ includeResolved: all }), errorSummary()]);
  return json({ items, summary });
});
