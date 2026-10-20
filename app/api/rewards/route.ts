import { api, json } from "@/lib/server/http";
import { getCurrentUser } from "@/lib/server/session";
import { listRewards } from "@/lib/server/community";

export const GET = api(async () => {
  const u = await getCurrentUser();
  return json(await listRewards(u?.id));
});
