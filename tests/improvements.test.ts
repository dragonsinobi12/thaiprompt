/**
 * ทดสอบสิ่งที่ปรับปรุงหลังได้รับความเห็นจากแบบสอบถามและผู้ทรงคุณวุฒิ (ธ.ค. 2569)
 */
import { beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createPglite, setDbForTests, type DB } from "@/lib/db";
import { syncOfficialContent } from "@/lib/db/sync";
import { posts, users, xpEvents } from "@/lib/db/schema";
import { ETHICS, PRACTICE_TASKS } from "@/lib/data";
import { evaluateRubric, GENERIC_RUBRIC } from "@/lib/practice";
import { PROFESSIONS } from "@/lib/professions";
import { isQualityPost, XP_RULES } from "@/lib/rewards";
import { postInput } from "@/lib/validation";
import { SEED_POSTS } from "@/scripts/seed-data";
import { ICONS } from "@/components/profession-icon";

let db: DB;
type U = typeof users.$inferSelect & { isAdmin: boolean };
const people: U[] = [];

beforeAll(async () => {
  delete process.env.OPENAI_API_KEY;
  db = await createPglite("memory://");
  setDbForTests(db);
  const { upsertUserFromLogin } = await import("@/lib/server/users");
  for (const n of ["author", "copycat", "r1", "r2", "r3"]) people.push({ ...(await upsertUserFromLogin({ provider: "google", providerAccountId: n, name: n, image: null })), isAdmin: false });
});

const input = (body: string, title = "ร่างข้อความนัดหมายลูกค้า") => ({ type: "prompt" as const, title, body, category: "งาน/เอกสาร", aiTag: "ChatGPT", professions: ["office"], uploadId: null });
const xpKinds = async (u: U) => (await db.select().from(xpEvents).where(eq(xpEvents.userId, u.id))).map((e) => e.kind);

describe("practice checker (Thai word boundaries)", () => {
  const pass = (text: string) => Object.fromEntries(evaluateRubric(text, GENERIC_RUBRIC).map((r) => [r.key, r.pass]));
  it("does not count words hidden inside other Thai words", () => {
    // "ตัวอย่าง" มี "อย่า" · "ข้อมูล" มี "ข้อ" · "ไม่ต้องการ" มี "ไม่ต้อง"
    expect(pass("ขอตัวอย่างข้อมูลอย่างละเอียด ฉันไม่ต้องการอะไรมาก")).toEqual({ role: false, context: false, format: false, constraint: false });
  });
  it("recognises all four components, including Thai digits", () => {
    expect(pass("คุณคือเลขานุการ สรุปบันทึกต่อไปนี้เป็น ๕ ข้อ อย่าเดาชื่อคน")).toEqual({ role: true, context: true, format: true, constraint: true });
  });
  it("every task has a worked example that passes its own rubric, and the bare brief does not", () => {
    for (const t of PRACTICE_TASKS) {
      expect(evaluateRubric(t.example, t.rubric).filter((r) => !r.pass).map((r) => `${t.id}:${r.key}`)).toEqual([]);
      expect(evaluateRubric(t.brief, t.rubric).every((r) => r.pass)).toBe(false);
    }
    expect(new Set(PRACTICE_TASKS.map((t) => t.id)).size).toBe(PRACTICE_TASKS.length);
  });
  it("each ethics question has exactly one right answer", () => {
    for (const q of ETHICS) expect(q.opts.filter((o) => o.ok).length).toBe(1);
  });
});

describe("quality-weighted XP", () => {
  it("a verified good post is worth more than several unverified posts", () => {
    expect(XP_RULES.post_quality.points).toBeGreaterThan(XP_RULES.post_published.points);
    expect(isQualityPost(10, 2)).toBe(false); // 5 ดาวแต่มีแค่ 2 คน
    expect(isQualityPost(11, 3)).toBe(false); // เฉลี่ย 3.67
    expect(isQualityPost(12, 3)).toBe(true);
  });
  it("awards the quality bonus once, only after enough good ratings", async () => {
    const { createPost, ratePost } = await import("@/lib/server/posts");
    const [author, , r1, r2, r3] = people;
    const { id, status } = await createPost(author, input("คุณคือผู้ช่วย ร่างข้อความนัดหมายลูกค้า [วันเวลา] ไม่เกิน 3 บรรทัด ห้ามใส่ราคา"));
    expect(status).toBe("published");
    await ratePost(r1, id, 5);
    await ratePost(r2, id, 4);
    expect(await xpKinds(author)).not.toContain("post_quality");
    await ratePost(r3, id, 4);
    await ratePost(r3, id, 5);
    expect((await xpKinds(author)).filter((k) => k === "post_quality").length).toBe(1);
  });
});

describe("duplicate content", () => {
  it("sends a copy of an existing post to review and gives no XP, even with different spacing", async () => {
    const { createPost, updatePost } = await import("@/lib/server/posts");
    const [author, copycat] = people;
    const body = "คุณคือบรรณาธิการ ช่วยตรวจคำผิดในบทความนี้ [บทความ] ตอบเป็นตาราง ห้ามเปลี่ยนความหมาย";
    const mine = await createPost(author, input(body, "ตรวจคำผิดบทความ"));
    expect(mine.status).toBe("published");
    const copy = await createPost(copycat, input(body.replace(/ /g, "\n\n"), "ช่วยตรวจบทความ"));
    expect(copy.status).toBe("pending");
    expect(copy.moderation.reasons.map((r) => r.code)).toContain("duplicate");
    expect(await xpKinds(copycat)).not.toContain("post_published");
    // แก้ไขโพสต์ของตัวเองโดยเนื้อหาไม่เปลี่ยน ต้องไม่ถูกมองว่าซ้ำกับตัวเอง
    expect((await updatePost(author, mine.id, input(body, "ตรวจคำผิดบทความ (แก้ชื่อ)"))).status).toBe("published");
  });
  it("copying an official post is also caught", async () => {
    const { createPost } = await import("@/lib/server/posts");
    const p1 = SEED_POSTS.find((p) => p.id === "p1")!;
    expect((await createPost(people[1], input(p1.body))).status).toBe("pending");
  });
});

describe("evidence shown on cards", () => {
  it("shows the tested model only while the prompt is the version that was tested", async () => {
    const { getPost } = await import("@/lib/server/posts");
    const { evidenceFor, sameVersion } = await import("@/lib/server/evidence");
    const p1 = await getPost("p1", null);
    expect(p1?.tested?.model).toMatch(/gpt/);
    expect(evidenceFor("p1", p1!.body)?.answer.length).toBeGreaterThan(20);
    expect(evidenceFor("p1", p1!.body.replace("5 บรรทัด", "9 บรรทัด"))).toBeNull();
    expect(sameVersion("สวัสดี [ชื่อ] ครับ", "สวัสดี น้ำฝน ครับ")).toBe(true);
    // โพสต์สร้างภาพไม่มีบันทึกการทดสอบ → ต้องไม่ขึ้นป้าย
    expect((await getPost("p3", null))?.tested).toBeNull();
  });
  it("redeploying without content changes keeps the updated date", async () => {
    const at = async (id: string) => (await db.select({ u: posts.updatedAt }).from(posts).where(eq(posts.id, id)))[0].u.getTime();
    const before = await at("p1");
    await new Promise((r) => setTimeout(r, 20));
    await syncOfficialContent(db);
    expect(await at("p1")).toBe(before);
    await db.update(posts).set({ title: "ชื่อเก่า" }).where(eq(posts.id, "p1"));
    await syncOfficialContent(db);
    expect(await at("p1")).toBeGreaterThan(before);
  });
});

describe("professions", () => {
  it("covers the professions requested in the survey and every profession has content and an icon", () => {
    const ids = PROFESSIONS.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["legal", "government"]));
    // คนที่อาชีพไม่เข้ากลุ่มหลักต้องมีหมวดของตัวเอง อยู่ท้ายรายการ และมี Prompt ให้ใช้จริง
    expect(PROFESSIONS.at(-1)).toMatchObject({ id: "other", label: "อาชีพอื่นๆ" });
    expect(SEED_POSTS.filter((s) => s.type === "prompt" && s.professions.includes("other")).length).toBeGreaterThanOrEqual(3);
    for (const p of PROFESSIONS) {
      expect(ICONS[p.icon], p.icon).toBeDefined();
      expect(SEED_POSTS.some((s) => s.professions.includes(p.id)), p.id).toBe(true);
    }
  });
});

describe("AI skill posts", () => {
  it("official skill posts pass the same validation as member posts", () => {
    const skills = SEED_POSTS.filter((p) => p.type === "extension");
    expect(skills.length).toBeGreaterThanOrEqual(5);
    for (const p of skills) {
      const r = postInput.safeParse(p);
      expect(r.success ? null : r.error.issues, p.id).toBeNull();
      expect(`${p.title} ${p.body}`, p.id).toMatch(/skill/i);
    }
  });
  it("shows skills in the main feed, and under their own type", async () => {
    const { listPosts } = await import("@/lib/server/posts");
    const all = await listPosts({ tab: "all", profession: "other", sort: "popular", cursor: 0, limit: 30 });
    expect(all.items.map((p) => p.id)).toEqual(expect.arrayContaining(["p49", "k5"]));
    // หน้าแรกยังนำด้วย Prompt แม้ยังไม่มีใครคัดลอกเลย
    const home = await listPosts({ tab: "all", sort: "popular", cursor: 0, limit: 30 });
    expect(home.items.every((p) => p.type === "prompt")).toBe(true);
    const only = await listPosts({ tab: "extension", sort: "popular", cursor: 0, limit: 30 });
    expect(only.items.every((p) => p.type === "extension")).toBe(true);
  });
  it("hides retired browser add-ons but never a member's post", async () => {
    const [sys] = await db.select({ id: posts.authorId }).from(posts).where(eq(posts.id, "p1"));
    const old = { type: "extension" as const, title: "ส่วนเสริมเดิม", body: "ส่วนเสริมของเบราว์เซอร์", category: "งาน/เอกสาร", aiTag: "Claude", professions: ["office"], status: "published" as const };
    await db.insert(posts).values([{ ...old, id: "e1", authorId: sys.id }, { ...old, id: "e2", authorId: null }]);
    await syncOfficialContent(db);
    const status = async (id: string) => (await db.select({ s: posts.status }).from(posts).where(eq(posts.id, id)))[0].s;
    expect(await status("e1")).toBe("removed");
    expect(await status("e2")).toBe("published");
    await db.delete(posts).where(inArray(posts.id, ["e1", "e2"]));
  });
});

describe("launch-phase trending", () => {
  it("puts image posts first without touching any counter, and stops once enough real members are active", async () => {
    const { isLaunchPhase, LAUNCH_MEMBERS, listPosts } = await import("@/lib/server/posts");
    const q = { tab: "all" as const, sort: "trending" as const, cursor: 0, limit: 30 };
    const copies = async () => (await db.select({ id: posts.id, c: posts.copyCount }).from(posts)).map((x) => `${x.id}:${x.c}`).sort();
    const before = await copies();
    expect(await isLaunchPhase()).toBe(true);
    const items = (await listPosts(q, null, { visualFirst: true })).items;
    const visual = items.map((p) => p.cat === "รูปภาพ" && !!p.image && !p.tested);
    expect(visual[0]).toBe(true);
    expect(visual.lastIndexOf(true)).toBeLessThan(visual.indexOf(false));
    expect(await copies()).toEqual(before);

    const member = (provider: string, i: number) => ({ accountKey: `${provider}:launch${i}`, provider, name: `m${i}`, handle: `${provider}_launch${i}` });
    // บัญชีจำลองไม่นับเป็นสมาชิกจริง
    await db.insert(users).values(Array.from({ length: LAUNCH_MEMBERS }, (_, i) => member("seed", i)));
    expect(await isLaunchPhase()).toBe(true);
    await db.insert(users).values(Array.from({ length: LAUNCH_MEMBERS }, (_, i) => member("google", i)));
    expect(await isLaunchPhase()).toBe(false);
  });
});
