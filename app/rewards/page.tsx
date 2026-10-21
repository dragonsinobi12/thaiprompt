import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { Shell } from "@/components/shell";
import { RewardsView } from "@/components/rewards-view";
import { leaderboard, listRewards } from "@/lib/server/community";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "รางวัล & อันดับ", description: "สะสม XP จากการแบ่งปันและฝึกเขียน Prompt เลื่อนเลเวล และรับรางวัล" };

/** อันดับรายสัปดาห์ใช้ร่วมกันทุกคน แคช 60 วินาที (เท่ากับ /api/leaderboard) */
const weekly = unstable_cache(() => leaderboard("week", 30), ["leaderboard-week-v2"], { revalidate: 60 });

/** เตรียมอันดับ + รายการรางวัลมาพร้อมหน้า → เปิดแล้วเห็นข้อมูลทันที ไม่ต้องรอโหลดอีกรอบบนมือถือ */
export default async function RewardsPage() {
  const user = await getCurrentUser();
  const [rows, rewards] = await Promise.all([weekly(), listRewards(user?.id)]);
  return (
    <Shell>
      <RewardsView initialRows={rows} initialRewards={rewards} initialUserId={user?.id ?? null} />
    </Shell>
  );
}
