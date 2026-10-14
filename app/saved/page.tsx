import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { SavedList } from "@/components/saved-list";

export const metadata: Metadata = { title: "บันทึกไว้" };

export default function SavedPage() {
  return (
    <Shell>
      <SavedList />
    </Shell>
  );
}
