import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { ProfileView } from "@/components/profile-view";

export const metadata: Metadata = { title: "โปรไฟล์" };

export default function ProfilePage() {
  return (
    <Shell>
      <ProfileView />
    </Shell>
  );
}
