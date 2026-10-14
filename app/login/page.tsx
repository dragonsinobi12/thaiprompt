import type { Metadata } from "next";
import { LoginPanel } from "@/components/login-panel";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

// อนุญาตเฉพาะ path ภายในเว็บ (กัน open redirect)
const safe = (u?: string) => (u && u.startsWith("/") && !u.startsWith("//") ? u : "/");

export default function LoginPage({
  searchParams,
}: {
  searchParams: { callbackUrl?: string; error?: string };
}) {
  return <LoginPanel callbackUrl={safe(searchParams.callbackUrl)} error={searchParams.error} />;
}
