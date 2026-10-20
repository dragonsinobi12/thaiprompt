import type { Metadata } from "next";
import { LoginPanel } from "@/components/login-panel";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

// อนุญาตเฉพาะ path ภายในเว็บ (กัน open redirect)
const safe = (u?: string) => (u && u.startsWith("/") && !u.startsWith("//") ? u : "/");

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const sp = await searchParams;
  return <LoginPanel callbackUrl={safe(sp.callbackUrl)} error={sp.error} />;
}
