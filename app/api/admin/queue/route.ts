import { api, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { adminOverview, adminQueue } from "@/lib/server/admin";

export const GET = api(async () => {
  await requireAdmin();
  const [overview, queue] = await Promise.all([adminOverview(), adminQueue()]);
  return json({ overview, ...queue });
});
