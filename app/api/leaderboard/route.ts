import { api, json } from "@/lib/server/http";
import { leaderboard } from "@/lib/server/community";

export const GET = api(async (req) => {
  const p = req.nextUrl.searchParams.get("period");
  const period = p === "all" || p === "month" ? p : "week";
  return json(await leaderboard(period, 30), { cache: "public, s-maxage=60, stale-while-revalidate=300" });
});
