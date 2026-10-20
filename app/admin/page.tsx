import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { AdminDashboard, AdminBootstrap } from "@/components/admin-dashboard";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "ผู้ดูแลระบบ", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const u = await getCurrentUser();
  if (!u) redirect("/login?callbackUrl=%2Fadmin");
  return <Shell>{u.isAdmin ? <AdminDashboard /> : <AdminBootstrap />}</Shell>;
}
