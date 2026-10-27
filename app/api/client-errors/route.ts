import { z } from "zod";
import { api, clientKey, json, readJson } from "@/lib/server/http";
import { hit } from "@/lib/server/ratelimit";
import { reportError } from "@/lib/server/monitor";

const input = z.object({
  message: z.string().min(1).max(500),
  stack: z.string().max(4000).optional(),
  path: z.string().max(300).optional(),
});

/** รับข้อผิดพลาดจากเบราว์เซอร์ (components/error-reporter.tsx) — จำกัด 10 ครั้ง/นาที/ผู้ใช้ */
export const POST = api(async (req) => {
  const r = await hit(`cerr:${clientKey(req)}`, 10, 60);
  if (!r.ok) return json({ ok: false }, { status: 202 });
  const b = input.parse(await readJson(req, 8 * 1024));
  const e = new Error(b.message);
  e.stack = b.stack ?? undefined;
  await reportError(e, { source: "client", path: b.path ?? null, method: "GET" });
  return json({ ok: true }, { status: 202 });
});
