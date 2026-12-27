import { api, json, readJson } from "@/lib/server/http";
import { getCurrentUser, requireUser } from "@/lib/server/session";
import { addComment, assertVisible, listComments } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { commentInput } from "@/lib/validation";

type C = { params: Promise<{ id: string }> };

export const GET = api<C>(async (_req, { params }) => {
  const { id } = await params;
  const viewer = await getCurrentUser();
  await assertVisible(id, viewer);
  return json(await listComments(id, viewer));
});

export const POST = api<C>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await limitOrThrow(`cmt:${user.id}`, 10, 600, "แสดงความคิดเห็นถี่ไปนิด รอสักครู่แล้วลองใหม่");
  const { text } = commentInput.parse(await readJson(req));
  return json(await addComment(user, id, text), { status: 201 });
});
