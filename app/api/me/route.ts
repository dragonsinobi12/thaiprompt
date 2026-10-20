import { api, json, readJson } from "@/lib/server/http";
import { getCurrentUser, requireUser } from "@/lib/server/session";
import { deleteMe, meSummary, updateMe } from "@/lib/server/community";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { profileInput } from "@/lib/validation";

export const GET = api(async () => {
  const u = await getCurrentUser();
  return json(u ? await meSummary(u) : null);
});

export const PATCH = api(async (req) => {
  const user = await requireUser({ terms: false });
  await limitOrThrow(`me:${user.id}`, 20, 3600);
  const input = profileInput.parse(await readJson(req));
  await updateMe(user, input);
  const fresh = await getCurrentUser();
  return json(fresh ? await meSummary(fresh) : null);
});

export const DELETE = api(async () => {
  const user = await requireUser({ terms: false });
  await deleteMe(user);
  return json({ ok: true });
});
