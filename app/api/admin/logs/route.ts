import { api, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { recentLogs } from "@/lib/server/admin";

export const GET = api(async () => {
  await requireAdmin();
  return json(await recentLogs(50));
});
