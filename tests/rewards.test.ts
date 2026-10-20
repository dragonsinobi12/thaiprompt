import { describe, expect, it } from "vitest";
import { badgesFor, levelFor, LEVELS, trendScore } from "@/lib/rewards";
import { postInput, profileInput } from "@/lib/validation";

describe("levels", () => {
  it("maps XP to level boundaries", () => {
    expect(levelFor(0).level).toBe(1);
    expect(levelFor(29).level).toBe(1);
    expect(levelFor(30).level).toBe(2);
    expect(levelFor(99999).level).toBe(LEVELS.at(-1)!.level);
    expect(levelFor(99999).next).toBeNull();
  });
  it("computes progress to next level", () => {
    const l = levelFor(65); // 30 → 100
    expect(l.progress).toBeCloseTo(0.5, 5);
    expect(l.toNext).toBe(35);
  });
});

describe("badges", () => {
  it("requires enough votes for popular creator", () => {
    const base = { xp: 0, publishedPosts: 1, bestPostRating: 5, bestPostVotes: 3, totalCopies: 0, practicePassed: 0, comments: 0 };
    expect(badgesFor(base).find((b) => b.id === "popular")!.earned).toBe(false);
    expect(badgesFor({ ...base, bestPostVotes: 10 }).find((b) => b.id === "popular")!.earned).toBe(true);
  });
});

describe("trending score", () => {
  it("weights recent activity higher than old activity", () => {
    const recent = trendScore([{ daysAgo: 0, copies: 10, bookmarks: 0, ratings: 0, views: 0 }]);
    const old = trendScore([{ daysAgo: 6, copies: 10, bookmarks: 0, ratings: 0, views: 0 }]);
    expect(recent).toBeGreaterThan(old * 3);
  });
  it("bookmarks count more than copies", () => {
    expect(trendScore([{ daysAgo: 0, copies: 0, bookmarks: 1, ratings: 0, views: 0 }])).toBeGreaterThan(
      trendScore([{ daysAgo: 0, copies: 1, bookmarks: 0, ratings: 0, views: 0 }]),
    );
  });
});

describe("validation", () => {
  const ok = { type: "prompt", title: "สรุปรายงาน", body: "ช่วยสรุปเนื้อหานี้ให้สั้นลง", category: "งาน/เอกสาร", aiTag: "ChatGPT", professions: ["office"] };
  it("accepts a valid prompt and trims control characters", () => {
    const r = postInput.parse({ ...ok, title: "  สรุป\u0007รายงาน  " });
    expect(r.title).toBe("สรุปรายงาน");
  });
  it("rejects unknown categories and too many professions", () => {
    expect(postInput.safeParse({ ...ok, category: "อื่น" }).success).toBe(false);
    expect(postInput.safeParse({ ...ok, professions: ["office", "student", "teacher", "hr"] }).success).toBe(false);
  });
  it("requires https links for extensions", () => {
    const ext = { ...ok, type: "extension", pros: ["ดี"], steps: ["ติดตั้ง"], difficulty: 1 };
    expect(postInput.safeParse({ ...ext, link: "javascript:alert(1)" }).success).toBe(false);
    expect(postInput.safeParse({ ...ext, link: "http://a.com" }).success).toBe(false);
    expect(postInput.safeParse({ ...ext, link: "https://chromewebstore.google.com/detail/x" }).success).toBe(true);
  });
  it("validates handles", () => {
    expect(profileInput.safeParse({ handle: "Pon_007" }).success).toBe(true);
    expect(profileInput.safeParse({ handle: "ปอน" }).success).toBe(false);
    expect(profileInput.safeParse({ handle: "a" }).success).toBe(false);
  });
});
