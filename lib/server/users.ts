import "server-only";
import { eq, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/lib/db";
import { users, type User } from "@/lib/db/schema";
import { hmac, randomId } from "./crypto";

export const SYSTEM_ACCOUNT_KEY = "system:thaiprompt";

export function accountKeyFor(provider: string, providerAccountId: string) {
  return hmac(`${provider}:${providerAccountId}`);
}

/** สร้าง/อัปเดตผู้ใช้ตอนล็อกอิน — เก็บเฉพาะ HMAC ของบัญชี ชื่อ และรูปโปรไฟล์ */
export async function upsertUserFromLogin(p: {
  provider: string;
  providerAccountId: string;
  name: string | null;
  image: string | null;
}): Promise<User> {
  const db = await getDb();
  const key = accountKeyFor(p.provider, p.providerAccountId);
  const name = (p.name || "สมาชิกใหม่").trim().slice(0, 40) || "สมาชิกใหม่";
  const image = p.image && /^https:\/\//.test(p.image) ? p.image.slice(0, 500) : null;

  for (let i = 0; i < 4; i++) {
    try {
      const [u] = await db
        .insert(users)
        .values({ accountKey: key, provider: p.provider, name, image, handle: `u${randomId(7)}` })
        .onConflictDoUpdate({
          target: users.accountKey,
          // ไม่ทับชื่อที่ผู้ใช้แก้เอง อัปเดตเฉพาะรูปโปรไฟล์และเวลาที่เข้าใช้ล่าสุด
          set: { image: sql`coalesce(excluded.image, ${users.image})`, lastSeenAt: sql`now()` },
        })
        .returning();
      return u;
    } catch (e) {
      // handle ซ้ำ (โอกาสน้อยมาก) → สุ่มใหม่
      if (i === 3 || !String((e as Error).message).includes("users_handle_uq")) throw e;
    }
  }
  throw new Error("unreachable");
}

export const findUserById = cache(async (id: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getDb();
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return u ?? null;
});

export async function findUserByHandle(handle: string) {
  const db = await getDb();
  const [u] = await db.select().from(users).where(eq(users.handle, handle.toLowerCase())).limit(1);
  return u ?? null;
}

export async function getSystemUser() {
  const db = await getDb();
  const [u] = await db.select().from(users).where(eq(users.accountKey, SYSTEM_ACCOUNT_KEY)).limit(1);
  return u ?? null;
}

export function isAdminUser(u: Pick<User, "id" | "role"> | null | undefined) {
  if (!u) return false;
  if (u.role === "admin") return true;
  const ids = (process.env.ADMIN_USER_IDS || "").split(/[,\s]+/).filter(Boolean);
  return ids.includes(u.id);
}
