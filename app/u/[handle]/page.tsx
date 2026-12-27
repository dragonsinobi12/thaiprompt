import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { ProfileShowcase } from "@/components/profile-showcase";
import { getProfile, userByHandle } from "@/lib/server/community";
import { getCurrentUser } from "@/lib/server/session";

/** ที่อยู่ที่ถอดรหัสไม่ได้ (เช่น /u/%) ถือว่าไม่พบผู้ใช้ ไม่ใช่ระบบขัดข้อง */
const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return "";
  }
};

type P = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle } = await params;
  const p = await userByHandle(decode(handle));
  return p ? { title: `${p.name} (@${p.handle})`, description: p.bio ?? `ผลงาน Prompt ของ ${p.name} บน ThaiPrompt` } : { title: "ไม่พบผู้ใช้" };
}

export default async function UserPage({ params }: P) {
  const { handle } = await params;
  const me = await getCurrentUser();
  const profile = await getProfile(decode(handle), me?.id);
  if (!profile) notFound();
  return (
    <Shell>
      <ProfileShowcase profile={profile} />
    </Shell>
  );
}
