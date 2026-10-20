import { api, clientKey, json } from "@/lib/server/http";
import { getCurrentUser } from "@/lib/server/session";
import { recordView } from "@/lib/server/posts";

export const POST = api<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const user = await getCurrentUser();
  await recordView(id, user ? `u:${user.id}` : `ip:${clientKey(req)}`);
  return json({ ok: true });
});
