import { z } from "zod";
import { api, json, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { decideComment } from "@/lib/server/admin";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const admin = await requireAdmin();
  const { action } = z.object({ action: z.enum(["approve", "hide"]) }).parse(await readJson(req));
  await decideComment(admin, id, action);
  return json({ ok: true });
});
