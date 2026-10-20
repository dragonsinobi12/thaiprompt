import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { api, clientKey, forbidden, json, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { safeEqual } from "@/lib/server/crypto";

/** ตั้งผู้ดูแลคนแรกด้วยรหัส ADMIN_BOOTSTRAP_TOKEN (ตั้งใน Vercel env) — ลบ env ทิ้งหลังใช้เสร็จได้ */
export const POST = api(async (req) => {
  await limitOrThrow(`boot:${clientKey(req)}`, 5, 3600);
  const user = await requireUser();
  const expected = process.env.ADMIN_BOOTSTRAP_TOKEN;
  const { token } = z.object({ token: z.string().min(1).max(200) }).parse(await readJson(req));
  if (!expected || expected.length < 12 || !safeEqual(token, expected)) throw forbidden("รหัสไม่ถูกต้อง");
  const db = await getDb();
  await db.update(users).set({ role: "admin" }).where(eq(users.id, user.id));
  return json({ ok: true });
});
