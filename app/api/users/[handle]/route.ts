import { api, json, notFound } from "@/lib/server/http";
import { getCurrentUser } from "@/lib/server/session";
import { getProfile } from "@/lib/server/community";

export const GET = api<{ params: Promise<{ handle: string }> }>(async (_req, { params }) => {
  const { handle } = await params;
  const me = await getCurrentUser();
  const p = await getProfile(handle, me?.id);
  if (!p) throw notFound("ไม่พบผู้ใช้");
  return json(p);
});
