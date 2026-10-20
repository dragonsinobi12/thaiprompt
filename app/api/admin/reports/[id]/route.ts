import { z } from "zod";
import { api, json, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { resolveReport } from "@/lib/server/admin";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const admin = await requireAdmin();
  const { action, reason } = z.object({ action: z.enum(["dismiss", "remove_post"]), reason: z.string().max(300).optional() }).parse(await readJson(req));
  await resolveReport(admin, id, action, reason);
  return json({ ok: true });
});
