import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { CreateWizard } from "@/components/create-wizard";
import { getCurrentUser } from "@/lib/server/session";
import { getPost } from "@/lib/server/posts";

export const metadata: Metadata = { title: "สร้างโพสต์", robots: { index: false } };

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(edit ? `/create?edit=${edit}` : "/create")}`);
  const existing = edit ? await getPost(edit, user) : null;
  if (edit && (!existing || (!existing.mine && !user.isAdmin))) redirect("/create");
  return (
    <Shell>
      <CreateWizard isAdmin={user.isAdmin} existing={existing} />
    </Shell>
  );
}
