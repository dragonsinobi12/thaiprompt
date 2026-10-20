import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WelcomeForm } from "@/components/welcome-form";
import { getCurrentUser, hasAcceptedTerms } from "@/lib/server/session";

export const metadata: Metadata = { title: "ยินดีต้อนรับ", robots: { index: false } };

const safe = (u?: string) => (u && u.startsWith("/") && !u.startsWith("//") && !u.startsWith("/welcome") ? u : "/");

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const returning = !!u.termsAcceptedAt && !hasAcceptedTerms(u);
  if (hasAcceptedTerms(u)) redirect(safe(next));
  return <WelcomeForm next={safe(next)} name={u.name} profession={u.profession} returning={returning} />;
}
