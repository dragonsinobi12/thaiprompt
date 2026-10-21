import { api, json, notFound } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { toggleCommentLike } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { FEATURES } from "@/lib/features";

/** กดถูกใจ / ยกเลิกถูกใจคอมเมนต์ */
export const POST = api<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  if (!FEATURES.commentLikes) throw notFound("ฟีเจอร์นี้ยังไม่เปิดใช้งาน");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  const user = await requireUser();
  await limitOrThrow(`clike:${user.id}`, 60, 60, "กดถูกใจถี่เกินไป ลองใหม่อีกครั้งในอีกสักครู่");
  return json(await toggleCommentLike(user, id));
});
