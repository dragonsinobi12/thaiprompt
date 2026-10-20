import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { RewardsView } from "@/components/rewards-view";

export const metadata: Metadata = { title: "รางวัล & อันดับ", description: "สะสม XP จากการแบ่งปันและฝึกเขียน Prompt เลื่อนเลเวล และรับรางวัล" };

export default function RewardsPage() {
  return (
    <Shell>
      <RewardsView />
    </Shell>
  );
}
