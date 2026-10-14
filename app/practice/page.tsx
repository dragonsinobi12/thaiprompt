import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { Practice } from "@/components/practice";

export const metadata: Metadata = { title: "โหมดฝึกซ้อม" };

export default function PracticePage() {
  return (
    <Shell>
      <Practice />
    </Shell>
  );
}
