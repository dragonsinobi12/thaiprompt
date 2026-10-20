import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { SettingsForm } from "@/components/settings-form";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "ตั้งค่าบัญชี", robots: { index: false } };

export default async function SettingsPage() {
  const u = await getCurrentUser();
  if (!u) redirect("/login?callbackUrl=%2Fsettings");
  return (
    <Shell>
      <SettingsForm initial={{ id: u.id, name: u.name, handle: u.handle, bio: u.bio ?? "", profession: u.profession, provider: u.provider }} />
    </Shell>
  );
}
