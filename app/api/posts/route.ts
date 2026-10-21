import { api, json, readJson } from "@/lib/server/http";
import { getCurrentUser, requireUser } from "@/lib/server/session";
import { createPost } from "@/lib/server/posts";
import { listPostsCached } from "@/lib/server/feed-cache";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { listQuery, postInput } from "@/lib/validation";

export const GET = api(async (req) => {
  const q = listQuery.parse(Object.fromEntries(req.nextUrl.searchParams));
  const viewer = await getCurrentUser();
  return json(await listPostsCached(q, viewer));
});

export const POST = api(async (req) => {
  const user = await requireUser();
  await limitOrThrow(`post:${user.id}`, 5, 600, "โพสต์ได้ไม่เกิน 5 โพสต์ใน 10 นาที");
  await limitOrThrow(`post-day:${user.id}`, 20, 86400, "โพสต์ได้ไม่เกิน 20 โพสต์ต่อวัน");
  const input = postInput.parse(await readJson(req));
  const r = await createPost(user, input);
  return json(r, { status: 201 });
});
