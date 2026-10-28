import { api, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { rescanPublished } from "@/lib/server/admin";

/** ตรวจเนื้อหาที่เผยแพร่แล้วซ้ำด้วยกฎล่าสุด รายการที่ไม่ผ่านกลับเข้าคิวรอตรวจ */
export const POST = api(async () => {
  const admin = await requireAdmin();
  await limitOrThrow(`rescan:${admin.id}`, 10, 3600);
  return json(await rescanPublished(admin));
});
