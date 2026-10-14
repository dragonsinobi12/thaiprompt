import { Hero } from "@/components/hero";
import { Shell } from "@/components/shell";
import { Feed } from "@/components/feed";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Shell>
        <Feed />
      </Shell>
    </>
  );
}
