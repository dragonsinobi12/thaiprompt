import { z } from "zod";
import { api, json, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { claimReward } from "@/lib/server/community";
import { limitOrThrow } from "@/lib/server/ratelimit";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await limitOrThrow(`claim:${user.id}`, 10, 3600);
  const { contact } = z.object({ contact: z.string().max(120).optional() }).parse(await readJson(req));
  return json(await claimReward(user, id, contact));
});
