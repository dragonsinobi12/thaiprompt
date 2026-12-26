import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { Shell } from "@/components/shell";
import { TrendingGrid } from "@/components/trending-grid";
import { isLaunchPhase, listPosts } from "@/lib/server/posts";

export const metadata: Metadata = { title: "มาแรง", description: "Prompt ที่ถูกคัดลอก บันทึก และให้คะแนนมากที่สุดในช่วงนี้" };

const SORTS = { trending: "trending", new: "new", rating: "rating" } as const;

/** แคชผลลัพธ์ 60 วินาที — หน้า Trending ถูกเปิดบ่อย ไม่จำเป็นต้อง query ทุกครั้ง (ลด workload ฐานข้อมูล) */
const getTrending = unstable_cache(
  async (sort: "trending" | "new" | "rating") => {
    // ช่วงเปิดตัวที่สมาชิกจริงยังน้อย: มาแรงจัดโพสต์ภาพขึ้นก่อน และแจ้งไว้บนหน้า (แท็บอื่นเรียงตามจริงเสมอ)
    const visualFirst = sort === "trending" && (await isLaunchPhase());
    // มาแรง: แท่นชูโรง 3 + ตาราง 20 ใบ (เต็มแถวพอดีทั้งแถวละ 4 และแถวละ 2)
    const { items } = await listPosts({ tab: "all", sort, cursor: 0, limit: sort === "trending" ? 23 : 24 }, null, { visualFirst });
    // ส่งเฉพาะข้อมูลที่การ์ดใช้ (ตัดเนื้อหา Prompt ยาว ๆ ออก) → หน้าเล็กลงและเปิดเร็วขึ้น
    return { visualFirst, items: items.map((p) => ({ ...p, body: p.body.slice(0, 240), pros: [], cons: [], steps: [] })) };
  },
  ["trending-v6"],
  { revalidate: 60, tags: ["posts"] },
);

export default async function TrendingPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const { sort: s } = await searchParams;
  const sort = SORTS[(s ?? "trending") as keyof typeof SORTS] ?? "trending";
  const { items, visualFirst } = await getTrending(sort);
  return (
    <Shell>
      <TrendingGrid items={items} sort={sort} visualFirst={visualFirst} />
    </Shell>
  );
}
