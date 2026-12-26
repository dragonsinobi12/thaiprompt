/**
 * ค้นหา: ภาษาไทยเขียนติดกัน จึงต้องเจอแม้พิมพ์ไม่ตรงทั้งวลี และสะกดได้ทั้งสองแบบ
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createPglite, setDbForTests } from "@/lib/db";
import { CATEGORIES, SUGGESTED_SEARCHES, TAGS_AI } from "@/lib/data";
import { searchPlan, suggestFor } from "@/lib/search";

type List = typeof import("@/lib/server/posts").listPosts;
let listPosts: List;
const find = (q: string, extra: Partial<Parameters<List>[0]> = {}) => listPosts({ tab: "all", sort: "popular", cursor: 0, limit: 30, q, ...extra });

beforeAll(async () => {
  setDbForTests(await createPglite("memory://"));
  ({ listPosts } = await import("@/lib/server/posts"));
});

describe("searchPlan", () => {
  it("splits Thai text into words and keeps loan words whole", () => {
    expect(searchPlan("อยากได้พรอมต์เขียนแคปชั่นขายของ").words).toEqual([["แคปชัน", "แคปชั่น"], ["ขาย"]]);
    expect(searchPlan("  SWOT   ธุรกิจ ")).toEqual({ phrase: ["swot ธุรกิจ"], words: [["swot"], ["ธุรกิจ"]] });
  });
  it("ignores filler words and never returns more than five words", () => {
    expect(searchPlan("ช่วยเขียน prompt ให้").words).toEqual([]);
    expect(searchPlan("สรุป รายงาน ประชุม อีเมล ลูกค้า โค้ด แปล").words).toHaveLength(5);
  });
});

describe("search results", () => {
  it("every suggested search finds a post whose title or text really matches", async () => {
    for (const q of SUGGESTED_SEARCHES) {
      const r = await find(q);
      expect(r.items.length, q).toBeGreaterThan(0);
      expect(r.approx, q).toBeUndefined();
    }
  });
  it("finds posts when the words are not next to each other, and in either spelling", async () => {
    expect((await find("สรุปประชุม")).items[0].title).toContain("ประชุม");
    const a = (await find("แคปชั่นขายของ")).items.map((p) => p.id);
    expect(a).toEqual((await find("แคปชันขายของ")).items.map((p) => p.id));
    expect(a.length).toBeGreaterThan(0);
  });
  it("puts an exact title match first", async () => {
    expect((await find("สรุปเอกสาร")).items[0].title.startsWith("สรุปเอกสาร")).toBe(true);
    expect((await find("chatgpt")).items[0].title.toLowerCase()).toContain("chatgpt");
  });
  it("offers close matches only when nothing matches every word, and says so", async () => {
    const r = await find("เขียนอีเมลลูกค้า");
    expect(r.approx).toBe(true);
    expect(r.items[0].title).toContain("อีเมล");
    const page2 = await find("เขียนอีเมลลูกค้า", { limit: 2, cursor: 2 });
    expect(page2.items.map((p) => p.id)).toEqual(r.items.slice(2, 4).map((p) => p.id));
  });
  it("still returns nothing for text that is not in any post, including wildcards and SQL", async () => {
    for (const q of ["ซซซฟฟฟ", "_____", "%%%", "' OR 1=1; DROP TABLE posts; --", "%' or 1=1 --"]) expect((await find(q)).items.map((p) => p.id), q).toEqual([]);
    // เครื่องหมาย % ถือเป็นตัวอักษรธรรมดา ไม่ใช่ "อะไรก็ได้"
    for (const p of (await find("%")).items) expect(`${p.title} ${p.body}`).toContain("%");
  });
  it("works together with the other filters", async () => {
    const r = await find("ภาพ", { cat: "รูปภาพ" });
    expect(r.items.length).toBeGreaterThan(0);
    expect(r.items.every((p) => p.cat === "รูปภาพ")).toBe(true);
  });
});

describe("tag suggestions", () => {
  it("understands both spellings and only suggests tags that exist", () => {
    expect(suggestFor("แคปชั่น", [])).toEqual(suggestFor("แคปชัน", []));
    expect(suggestFor("แคปชัน", []).length).toBeGreaterThan(0);
    for (const t of suggestFor("สรุปรายงาน", [])) expect([...CATEGORIES, ...TAGS_AI]).toContain(t);
  });
});
