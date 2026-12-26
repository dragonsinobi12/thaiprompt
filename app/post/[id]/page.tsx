import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { PostDetail } from "@/components/post-detail";
import { getPost } from "@/lib/server/posts";
import { evidenceFor } from "@/lib/server/evidence";
import { getCurrentUser } from "@/lib/server/session";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const p = await getPost(id, null);
  if (!p) return { title: "ไม่พบโพสต์", robots: { index: false } };
  const desc = p.body.replace(/\s+/g, " ").slice(0, 150);
  return {
    title: p.title,
    description: desc,
    openGraph: { title: p.title, description: desc, type: "article", images: p.image?.startsWith("http") || p.image?.startsWith("/images/") ? [p.image] : undefined },
  };
}

export default async function PostPage({ params }: P) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  const post = await getPost(id, viewer);
  if (!post) notFound();
  return (
    <Shell width="content">
      <PostDetail initial={post} isAdmin={!!viewer?.isAdmin} evidence={post.tested ? evidenceFor(post.id, post.body) : null} />
    </Shell>
  );
}
