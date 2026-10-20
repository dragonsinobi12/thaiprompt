import { z } from "zod";
import { api, json, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { decidePost } from "@/lib/server/admin";

const body = z.object({ action: z.enum(["approve", "reject", "remove"]), reason: z.string().max(300).optional() });

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const admin = await requireAdmin();
  const { action, reason } = body.parse(await readJson(req));
  await decidePost(admin, id, action, reason);
  return json({ ok: true });
});
