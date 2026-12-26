import { Hero } from "@/components/hero";
import { Shell } from "@/components/shell";
import { Feed } from "@/components/feed";
import { ProfessionStrip } from "@/components/profession-picker";
import { heroPosts, homeFeed } from "@/lib/server/feed-cache";

/** สร้างหน้าใหม่อย่างมากทุก 60 วินาที · โพสต์ใหม่/แก้ไข/ลบ จะล้างแคชผ่านแท็ก posts ทันที */
export const revalidate = 60;

export default async function HomePage() {
  const [initial, hero] = await Promise.all([homeFeed(), heroPosts()]);
  return (
    <>
      <Hero posts={hero} />
      <Shell width="feed">
        <div id="feed" className="scroll-mt-20 lg:-mt-3">
          <ProfessionStrip />
          <Feed initial={initial} />
        </div>
      </Shell>
    </>
  );
}
