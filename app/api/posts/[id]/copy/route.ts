import { api, clientKey, json } from "@/lib/server/http";
import { getCurrentUser } from "@/lib/server/session";
import { recordCopy } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";

/** นับการคัดลอก (ไม่ต้องล็อกอิน) — นับซ้ำได้ 1 ครั้ง/คน/โพสต์/วัน */
export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const key = clientKey(req);
  await limitOrThrow(`copy-ip:${key}`, 200, 3600);
  const user = await getCurrentUser();
  return json(await recordCopy(id, user ? `u:${user.id}` : `ip:${key}`));
});
