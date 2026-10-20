import { api, json, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { ratePost } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { rateInput } from "@/lib/validation";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await limitOrThrow(`rate:${user.id}`, 60, 600);
  const { stars } = rateInput.parse(await readJson(req));
  return json(await ratePost(user, id, stars));
});
