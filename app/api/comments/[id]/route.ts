import { api, json } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { deleteComment } from "@/lib/server/posts";

export const DELETE = api<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: true });
  await deleteComment(await requireUser(), id);
  return json({ ok: true });
});
