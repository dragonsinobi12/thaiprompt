import { z } from "zod";
import { api, json, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { setUserStatus } from "@/lib/server/admin";

export const POST = api<{ params: Promise<{ handle: string }> }>(async (req, { params }) => {
  const { handle } = await params;
  const admin = await requireAdmin();
  const { status } = z.object({ status: z.enum(["active", "banned"]) }).parse(await readJson(req));
  await setUserStatus(admin, handle, status);
  return json({ ok: true });
});
