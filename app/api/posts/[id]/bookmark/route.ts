import { api, json, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { toggleBookmark } from "@/lib/server/posts";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { bookmarkInput } from "@/lib/validation";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await limitOrThrow(`bm:${user.id}`, 120, 600);
  const { saved } = bookmarkInput.parse(await readJson(req));
  return json(await toggleBookmark(user, id, saved));
});
