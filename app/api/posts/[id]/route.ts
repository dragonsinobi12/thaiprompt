import { api, json, notFound, readJson } from "@/lib/server/http";
import { getCurrentUser, requireUser } from "@/lib/server/session";
import { deletePost, getPost, updatePost } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { postInput } from "@/lib/validation";

type C = { params: Promise<{ id: string }> };

export const GET = api<C>(async (_req, { params }) => {
  const { id } = await params;
  const p = await getPost(id, await getCurrentUser());
  if (!p) throw notFound("ไม่พบโพสต์");
  return json(p);
});

export const PUT = api<C>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await limitOrThrow(`edit:${user.id}`, 20, 3600);
  return json(await updatePost(user, id, postInput.parse(await readJson(req))));
});

export const DELETE = api<C>(async (_req, { params }) => {
  const { id } = await params;
  await deletePost(await requireUser(), id);
  return json({ ok: true });
});
