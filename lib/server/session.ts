import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { decode } from "next-auth/jwt";
import { authOptions } from "@/lib/auth";
import type { User } from "@/lib/db/schema";
import { TERMS_VERSION } from "@/lib/terms";
import { ApiError, forbidden, unauthorized } from "./http";
import { findUserById, isAdminUser } from "./users";

/** ผู้ใช้ปัจจุบันจากฐานข้อมูล (แหล่งความจริงของสิทธิ์ ไม่เชื่อค่าจาก cookie อย่างเดียว) */
export const getCurrentUser = cache(async function getCurrentUser(): Promise<(User & { isAdmin: boolean }) | null> {
  // ถอดรหัส JWT จาก cookie โดยตรง (เร็วกว่า getServerSession ที่ต้องรัน session callback อีกรอบ)
  const jar = await cookies();
  const raw = jar.get("__Secure-next-auth.session-token")?.value ?? jar.get("next-auth.session-token")?.value;
  if (!raw || !authOptions.secret) return null;
  const token = await decode({ token: raw, secret: authOptions.secret }).catch(() => null);
  const id = token?.uid;
  if (!id) return null;
  const u = await findUserById(id);
  if (!u || u.status !== "active") return null;
  return { ...u, isAdmin: isAdminUser(u) };
});

/** ต้องล็อกอิน และ (ค่าเริ่มต้น) ต้องยอมรับเงื่อนไขการใช้บริการแล้ว */
export async function requireUser(opts: { terms?: boolean } = {}) {
  const u = await getCurrentUser();
  if (!u) throw unauthorized();
  if (opts.terms !== false && !hasAcceptedTerms(u)) {
    throw new ApiError(403, "terms_required", "อ่านและยอมรับเงื่อนไขการใช้บริการก่อน แล้วใช้งานส่วนนี้ได้เลย");
  }
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (!u.isAdmin) throw forbidden("ส่วนนี้สำหรับผู้ดูแล");
  return u;
}

export function hasAcceptedTerms(u: Pick<User, "termsAcceptedAt" | "termsVersion">) {
  return !!u.termsAcceptedAt && u.termsVersion === TERMS_VERSION;
}
