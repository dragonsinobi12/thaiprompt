import { z } from "zod";
import { api, json, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { decideClaim } from "@/lib/server/admin";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const admin = await requireAdmin();
  const { action } = z.object({ action: z.enum(["approve", "reject", "fulfil"]) }).parse(await readJson(req));
  await decideClaim(admin, id, action);
  return json({ ok: true });
});
