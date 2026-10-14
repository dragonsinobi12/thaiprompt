import { Shell } from "@/components/shell";
import { PostDetail } from "@/components/post-detail";

export default function PostPage({ params }: { params: { id: string } }) {
  return (
    <Shell>
      <PostDetail id={params.id} />
    </Shell>
  );
}
