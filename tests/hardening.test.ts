/**
 * เทสต์ชุดเสริมความแข็งแรง (รอบปรับปรุง ต.ค. 2569)
 * - คัดกรองรูปก่อนเก็บ: รูปที่ถูกบล็อกต้องไม่ถูกบันทึกที่ใดเลย
 * - งานบำรุงรักษา: ล้าง rate_limits ที่หมดอายุ และรูปที่ไม่ได้ใช้เกิน 24 ชม.
 * - การรับรางวัลจำนวนจำกัดแบบ atomic: กดพร้อมกันต้องไม่แจกเกิน stock
 * - Error monitoring: ข้อผิดพลาดซ้ำรวมเป็นแถวเดียว และตัดข้อมูลส่วนบุคคลออก
 */
import { beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { createPglite, rowsOf, setDbForTests, type DB } from "@/lib/db";
import { errorEvents, posts, rateLimits, rewardClaims, rewards, uploads, users } from "@/lib/db/schema";

let db: DB;
type U = typeof users.$inferSelect & { isAdmin: boolean };
let u1: U, u2: U, u3: U;

// PNG ขนาด 1×1 ที่ถูกต้อง
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

beforeAll(async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  db = await createPglite("memory://");
  setDbForTests(db);
  const { upsertUserFromLogin } = await import("@/lib/server/users");
  const mk = async (n: string) => ({ ...(await upsertUserFromLogin({ provider: "google", providerAccountId: n, name: n, image: null })), isAdmin: false });
  u1 = await mk("h1");
  u2 = await mk("h2");
  u3 = await mk("h3");
});

const countUploads = async () => Number(rowsOf<{ n: number }>(await db.execute(sql`select count(*)::int as n from uploads`))[0].n);

describe("image moderation happens before storage", () => {
  it("a blocked image is rejected and nothing is stored", async () => {
    const { saveUpload } = await import("@/lib/server/storage");
    const before = await countUploads();
    const blocked = async () => ({
      decision: "block" as const,
      reasons: [{ source: "ai" as const, code: "sexual/minors", label: "เนื้อหาทางเพศเกี่ยวกับผู้เยาว์", severity: "block" as const }],
      ai: null,
      checkedAt: new Date().toISOString(),
    });
    await expect(saveUpload(u1.id, PNG, { moderateImage: blocked })).rejects.toMatchObject({ status: 400 });
    expect(await countUploads()).toBe(before);
  });

  it("an allowed image is stored with its moderation result", async () => {
    const { saveUpload } = await import("@/lib/server/storage");
    const ok = async () => ({ decision: "allow" as const, reasons: [], ai: null, checkedAt: new Date().toISOString() });
    const r = await saveUpload(u1.id, PNG, { moderateImage: ok });
    expect(r.url).toBe(`/api/images/${r.id}`);
    const [row] = await db.select().from(uploads).where(eq(uploads.id, r.id));
    expect(row.moderation?.decision).toBe("allow");
  });

  it("rejects files that are not real images even if they claim to be", async () => {
    const { saveUpload } = await import("@/lib/server/storage");
    await expect(saveUpload(u1.id, Buffer.from("<svg onload=alert(1)>hello world</svg>"))).rejects.toMatchObject({ status: 400 });
  });
});

describe("maintenance job", () => {
  it("removes expired rate limits and orphan uploads, keeps fresh and in-use data", async () => {
    const { runMaintenance } = await import("@/lib/server/maintenance");
    await db.insert(rateLimits).values([
      { key: "old:1", windowStart: new Date(Date.now() - 3 * 86400_000), count: 1 },
      { key: "old:2", windowStart: new Date(Date.now() - 5 * 86400_000), count: 4 },
      { key: "fresh:1", windowStart: new Date(), count: 1 },
    ]);
    const old = new Date(Date.now() - 2 * 86400_000);
    await db.insert(uploads).values([
      { id: "orphan-old", ownerId: u1.id, url: "/api/images/orphan-old", mime: "image/png", bytes: 10, data: PNG, createdAt: old },
      { id: "orphan-new", ownerId: u1.id, url: "/api/images/orphan-new", mime: "image/png", bytes: 10, data: PNG },
      { id: "in-use", ownerId: u1.id, url: "/api/images/in-use", mime: "image/png", bytes: 10, data: PNG, createdAt: old },
    ]);
    await db.insert(posts).values({ id: "pimg1", authorId: u1.id, type: "prompt", title: "มีรูป", body: "คุณคือ…", category: "รูปภาพ", aiTag: "ChatGPT", professions: [], imageUrl: "/api/images/in-use", status: "published", moderation: { decision: "allow", reasons: [], ai: null, checkedAt: "" } });

    const r = await runMaintenance();
    expect(r.rateLimitsDeleted).toBeGreaterThanOrEqual(2);
    expect(r.orphanUploadsDeleted).toBe(1);
    const keys = (await db.select({ k: rateLimits.key }).from(rateLimits)).map((x) => x.k);
    expect(keys).toContain("fresh:1");
    expect(keys).not.toContain("old:1");
    const ids = (await db.select({ id: uploads.id }).from(uploads)).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["orphan-new", "in-use"]));
    expect(ids).not.toContain("orphan-old");
  });
});

describe("limited rewards are claimed atomically", () => {
  it("10 users pressing at the same time on a reward with stock 3 → exactly 3 winners, stock 0", async () => {
    const { claimReward } = await import("@/lib/server/community");
    await db.insert(rewards).values({ id: "sponsor-test", title: "ทดสอบ", description: "ทดสอบ", kind: "sponsored", minLevel: 1, stock: 3 });
    const { upsertUserFromLogin } = await import("@/lib/server/users");
    const people = await Promise.all(Array.from({ length: 10 }, (_, i) => upsertUserFromLogin({ provider: "google", providerAccountId: `race${i}`, name: `race${i}`, image: null })));
    const results = await Promise.allSettled(people.map((p) => claimReward(p, "sponsor-test", "line: test")));
    expect(results.filter((r) => r.status === "fulfilled").length).toBe(3);
    const [rw] = await db.select({ stock: rewards.stock }).from(rewards).where(eq(rewards.id, "sponsor-test"));
    expect(rw.stock).toBe(0);
    const claims = await db.select().from(rewardClaims).where(eq(rewardClaims.rewardId, "sponsor-test"));
    expect(claims.length).toBe(3);
  });

  it("claiming twice does not consume stock", async () => {
    const { claimReward } = await import("@/lib/server/community");
    await db.insert(rewards).values({ id: "sponsor-twice", title: "ทดสอบ", description: "ทดสอบ", kind: "sponsored", minLevel: 1, stock: 2 });
    await claimReward(u2, "sponsor-twice", "line: u2");
    await expect(claimReward(u2, "sponsor-twice", "line: u2")).rejects.toMatchObject({ status: 400 });
    const [rw] = await db.select({ stock: rewards.stock }).from(rewards).where(eq(rewards.id, "sponsor-twice"));
    expect(rw.stock).toBe(1);
    expect((await claimReward(u3, "sponsor-twice", "line: u3")).status).toBe("pending");
  });
});

describe("error monitoring", () => {
  it("groups repeated errors by fingerprint and strips personal data", async () => {
    const { reportError, listErrors, resolveError, errorSummary } = await import("@/lib/server/monitor");
    for (let i = 0; i < 3; i++) {
      await reportError(new Error(`DB timeout for somchai@example.com after ${100 + i} ms`), { source: "api", path: `/api/posts/abc${i}xyz/rate`, method: "POST" });
    }
    const rows = await db.select().from(errorEvents);
    expect(rows.length).toBe(1);
    expect(rows[0].count).toBe(3);
    expect(rows[0].path).toBe("/api/posts/:id/rate");
    expect(rows[0].message).not.toContain("somchai@example.com");
    expect((await errorSummary()).open).toBe(1);
    await resolveError(rows[0].id);
    expect(await listErrors()).toHaveLength(0);
    // เกิดซ้ำหลังแก้แล้ว → เปิดใหม่อัตโนมัติ
    await reportError(new Error("DB timeout for x@y.co after 1 ms"), { source: "api", path: "/api/posts/zzz/rate", method: "POST" });
    expect((await listErrors())[0].count).toBe(4);
  });

  it("never throws even when the database is unavailable", async () => {
    const { reportError } = await import("@/lib/server/monitor");
    setDbForTests(null as unknown as DB);
    await expect(reportError(new Error("x"), { source: "client" })).resolves.toBeUndefined();
    setDbForTests(db);
  });
});

describe("rescan of already-published content", () => {
  it("moves published posts/comments that break the latest rules back to the review queue, skipping admin-approved ones", async () => {
    const { rescanPublished } = await import("@/lib/server/admin");
    const { comments } = await import("@/lib/db/schema");
    const mod = { decision: "allow" as const, reasons: [], ai: null, checkedAt: "" };
    const base = { authorId: u1.id, type: "prompt" as const, category: "งาน/เอกสาร", aiTag: "ChatGPT", professions: [], status: "published" as const, moderation: mod };
    await db.insert(posts).values([
      { ...base, id: "rs-bad", title: "สรุปงานแม่งเร็วมาก", body: "คุณคือเลขา ช่วยสรุปงาน" },
      { ...base, id: "rs-ok", title: "สรุปรายงานประชุม", body: "คุณคือเลขา ช่วยสรุปรายงาน" },
      { ...base, id: "rs-approved", title: "สรุปงานแม่งเร็ว (ผู้ดูแลอนุมัติแล้ว)", body: "คุณคือเลขา", reviewedBy: u3.id },
    ]);
    await db.insert(comments).values({ postId: "rs-ok", userId: u2.id, body: "ห่วยแตก ไอ้ควาย", status: "published" });
    const admin = { ...u3, isAdmin: true };
    const r = await rescanPublished(admin);
    expect(r.flaggedPosts.map((p) => p.id)).toEqual(["rs-bad"]);
    expect(r.flaggedComments).toBe(1);
    const st = Object.fromEntries((await db.select({ id: posts.id, s: posts.status }).from(posts).where(sql`${posts.id} like 'rs-%'`)).map((x) => [x.id, x.s]));
    expect(st).toEqual({ "rs-bad": "pending", "rs-ok": "published", "rs-approved": "published" });
  });
});
