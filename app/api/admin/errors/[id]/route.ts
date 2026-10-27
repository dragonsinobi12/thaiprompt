import { z } from "zod";
import { api, json, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { resolveError } from "@/lib/server/monitor";

/** ทำเครื่องหมายว่าแก้แล้ว / เปิดใหม่ */
export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "not_found" }, { status: 404 });
  const { resolved } = z.object({ resolved: z.boolean().default(true) }).parse(await readJson(req));
  await resolveError(id, resolved);
  return json({ ok: true });
});
