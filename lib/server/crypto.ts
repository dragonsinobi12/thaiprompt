import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function secret() {
  const s = process.env.ACCOUNT_HASH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("ต้องตั้งค่า ACCOUNT_HASH_SECRET หรือ NEXTAUTH_SECRET");
    return "thaiprompt-dev-secret-change-me";
  }
  return s;
}

/** HMAC-SHA256 แบบ base64url — ใช้แทนการเก็บ id จริงจากผู้ให้บริการล็อกอิน / IP ของผู้ใช้ */
export function hmac(value: string, purpose = "account") {
  return createHmac("sha256", `${purpose}:${secret()}`).update(value).digest("base64url");
}

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
export function randomId(len = 10) {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
