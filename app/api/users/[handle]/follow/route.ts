import { api, json } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { toggleFollow } from "@/lib/server/community";
import { limitOrThrow } from "@/lib/server/ratelimit";

export const POST = api<{ params: Promise<{ handle: string }> }>(async (_req, { params }) => {
  const { handle } = await params;
  const user = await requireUser();
  await limitOrThrow(`follow:${user.id}`, 60, 600);
  return json(await toggleFollow(user, handle));
});
