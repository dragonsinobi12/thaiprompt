import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { ProfileShowcase } from "@/components/profile-showcase";
import { getProfile, userByHandle } from "@/lib/server/community";
import { getCurrentUser } from "@/lib/server/session";

type P = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle } = await params;
  const p = await userByHandle(decodeURIComponent(handle));
  return p ? { title: `${p.name} (@${p.handle})`, description: p.bio ?? `ผลงาน Prompt ของ ${p.name} บน ThaiPrompt` } : { title: "ไม่พบผู้ใช้" };
}

export default async function UserPage({ params }: P) {
  const { handle } = await params;
  const me = await getCurrentUser();
  const profile = await getProfile(decodeURIComponent(handle), me?.id);
  if (!profile) notFound();
  return (
    <Shell>
      <ProfileShowcase profile={profile} />
    </Shell>
  );
}
