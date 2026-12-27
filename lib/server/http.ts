import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { hmac } from "./crypto";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const bad = (msg: string, extra?: Record<string, unknown>) => new ApiError(400, "bad_request", msg, extra);
export const unauthorized = () => new ApiError(401, "unauthorized", "เข้าสู่ระบบก่อน แล้วลองอีกครั้ง");
export const forbidden = (msg = "ไม่มีสิทธิ์ทำรายการนี้") => new ApiError(403, "forbidden", msg);
export const notFound = (msg = "ไม่พบข้อมูล") => new ApiError(404, "not_found", msg);

export function json<T>(data: T, init?: ResponseInit & { cache?: string }) {
  const res = NextResponse.json(data, init);
  if (init?.cache) res.headers.set("Cache-Control", init.cache);
  else if (!res.headers.has("Cache-Control")) res.headers.set("Cache-Control", "no-store");
  return res;
}

/** ป้องกัน CSRF สำหรับคำขอที่เปลี่ยนข้อมูล: ต้องมาจากโดเมนเดียวกันเท่านั้น */
export function assertSameOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) throw forbidden("คำขอไม่ถูกต้อง (origin)");
  try {
    if (new URL(origin).host !== host) throw forbidden("คำขอไม่ถูกต้อง (origin)");
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw forbidden("คำขอไม่ถูกต้อง (origin)");
  }
}

/** ใช้เป็นตัวระบุผู้ใช้ที่ไม่ล็อกอินแบบไม่เก็บ IP จริง */
export function clientKey(req: Request) {
  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  return hmac(ip, "ip").slice(0, 22);
}

type Handler<C> = (req: NextRequest, ctx: C) => Promise<Response>;

/** ตัวห่อ API: ตรวจ origin, แปลง error เป็น JSON ภาษาไทย, ไม่เปิดเผยรายละเอียดภายใน */
export function api<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      assertSameOrigin(req);
      // อักขระ NUL เก็บในฐานข้อมูลไม่ได้ ตอบว่าคำขอไม่ถูกต้องแทนการปล่อยให้ระบบขัดข้อง
      if (/%00/.test(req.url)) throw bad("คำขอไม่ถูกต้อง");
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) {
        // 413 = ตอบก่อนอ่านเนื้อหาจนจบ ต้องบอกให้ปิดการเชื่อมต่อ ไม่เช่นนั้นคำขอถัดไปบนสายเดิมจะถูกตัด (ECONNRESET)
        return json({ error: e.code, message: e.message, ...e.extra }, { status: e.status, ...(e.status === 413 ? { headers: { connection: "close" } } : {}) });
      }
      if (e instanceof ZodError) {
        const first = e.issues[0];
        return json(
          { error: "invalid", message: first?.message ?? "ข้อมูลไม่ถูกต้อง", field: first?.path.join(".") },
          { status: 400 },
        );
      }
      console.error("[api]", req.method, req.nextUrl.pathname, e);
      const { reportError } = await import("./monitor");
      await reportError(e, { source: "api", path: req.nextUrl.pathname, method: req.method });
      return json({ error: "server_error", message: "ระบบขัดข้องชั่วคราว ลองใหม่อีกครั้งได้เลย" }, { status: 500 });
    }
  };
}

export async function readJson(req: Request, maxBytes = 64 * 1024): Promise<unknown> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) throw new ApiError(413, "too_large", "ข้อมูลมีขนาดใหญ่เกินไป");
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "too_large", "ข้อมูลมีขนาดใหญ่เกินไป");
  try {
    return text ? JSON.parse(text, (_k, v) => (typeof v === "string" ? v.replaceAll("\u0000", "") : v)) : {};
  } catch {
    throw bad("รูปแบบข้อมูลไม่ถูกต้อง");
  }
}
