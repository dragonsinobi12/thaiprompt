import { Hero } from "@/components/hero";
import { Shell } from "@/components/shell";
import { Feed } from "@/components/feed";
import { ProfessionStrip } from "@/components/profession-picker";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Shell>
        <ProfessionStrip />
        <Feed />
      </Shell>
    </>
  );
}
