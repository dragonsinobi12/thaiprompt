import { api, json, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { reportPost } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { reportInput } from "@/lib/validation";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await limitOrThrow(`report:${user.id}`, 10, 86400);
  const { reason, detail } = reportInput.parse(await readJson(req));
  return json(await reportPost(user, id, reason, detail));
});
