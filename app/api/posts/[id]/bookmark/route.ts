import { api, json } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { toggleBookmark } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";

export const POST = api<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await limitOrThrow(`bm:${user.id}`, 120, 600);
  return json(await toggleBookmark(user, id));
});
