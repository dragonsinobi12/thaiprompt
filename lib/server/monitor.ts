import "server-only";
import { createHash } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { getDb, rowsOf } from "@/lib/db";
import { errorEvents } from "@/lib/db/schema";

/**
 * ระบบแจ้งเตือนข้อผิดพลาด (Error monitoring) แบบไม่ต้องสมัครบริการภายนอก
 * - บันทึกลงตาราง error_events โดยรวมข้อผิดพลาดเดียวกันเป็นแถวเดียว (fingerprint) แล้วนับจำนวนครั้ง
 * - ผู้ดูแลดูได้ที่ /admin → แท็บ "ข้อผิดพลาด" และกด "แก้แล้ว" ได้
 * - ตั้ง ALERT_WEBHOOK_URL (Discord หรือ Slack incoming webhook) เพื่อรับแจ้งเตือนทันทีเมื่อเกิดข้อผิดพลาดใหม่
 *   หรือเมื่อข้อผิดพลาดเดิมเกิดซ้ำครบ 10 / 100 / 1000 ครั้ง
 * - ฟังก์ชันนี้ไม่ throw เด็ดขาด (การบันทึกข้อผิดพลาดต้องไม่ทำให้ระบบล้มซ้ำ)
 */
export type ErrorSource = "api" | "render" | "client" | "cron";

export interface ErrorContext {
  source: ErrorSource;
  path?: string | null;
  method?: string | null;
  /** ข้อความเพิ่มเติม เช่น digest ของ React */
  extra?: string | null;
}

const MAX_MSG = 500;
const MAX_STACK = 4000;

/** ตัดข้อมูลที่อาจเป็นข้อมูลส่วนบุคคล/ความลับออกจากข้อความก่อนบันทึก */
export function scrub(s: string) {
  return s
    .replace(/(postgres(?:ql)?:\/\/)[^\s@]+@/gi, "$1***@")
    .replace(/\b(sk|pk|rk)-[A-Za-z0-9_-]{10,}/g, "$1-***")
    .replace(/\b(Bearer)\s+[A-Za-z0-9._~+/-]+=*/gi, "$1 ***")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "<email>")
    .replace(/\b\d{13}\b/g, "<13-digits>")
    .replace(/\b0\d{8,9}\b/g, "<phone>");
}

/** path แบบไม่มี query และแทน id ด้วย :id เพื่อให้ข้อผิดพลาดแบบเดียวกันรวมเป็นแถวเดียว */
export function normalizePath(p?: string | null) {
  if (!p) return null;
  const path = p.split("?")[0].slice(0, 200);
  const ID_PARENTS = new Set(["post", "posts", "u", "users", "comments", "images", "rewards", "claims", "reports", "errors"]);
  const segs = path.split("/");
  return segs.map((seg, i) => (i > 0 && seg && ID_PARENTS.has(segs[i - 1]) ? ":id" : seg)).join("/");
}

export function fingerprintOf(source: string, message: string, path: string | null) {
  const firstLine = message.split("\n")[0].replace(/\d+/g, "#").slice(0, 200);
  return createHash("sha256").update(`${source}|${path ?? ""}|${firstLine}`).digest("hex").slice(0, 32);
}

const ALERT_AT = new Set([1, 10, 100, 1000]);

async function alert(text: string) {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url || !/^https:\/\//.test(url)) return;
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 3000);
    // Discord ใช้ content, Slack ใช้ text — ส่งทั้งสองช่องให้ใช้ได้กับทั้งสองบริการ
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: text.slice(0, 1900), text: text.slice(0, 1900) }),
      signal: ac.signal,
    });
    clearTimeout(t);
  } catch {}
}

export async function reportError(err: unknown, ctx: ErrorContext): Promise<void> {
  try {
    const e = err instanceof Error ? err : new Error(typeof err === "string" ? err : JSON.stringify(err));
    const message = scrub(`${e.name && e.name !== "Error" ? e.name + ": " : ""}${e.message || "unknown error"}${ctx.extra ? ` [${ctx.extra}]` : ""}`).slice(0, MAX_MSG);
    const stack = e.stack ? scrub(e.stack).slice(0, MAX_STACK) : null;
    const path = normalizePath(ctx.path);
    const fp = fingerprintOf(ctx.source, message, path);

    // บันทึกแบบมีโครงสร้างใน log ของ Vercel เสมอ (ค้นหาได้ด้วยคำว่า [error-event])
    console.error("[error-event]", JSON.stringify({ source: ctx.source, path, method: ctx.method, message, fp }));

    const db = await getDb();
    const rows = rowsOf<{ count: number; resolved: boolean }>(
      await db.execute(sql`
        insert into error_events (fingerprint, source, message, stack, path, method)
        values (${fp}, ${ctx.source}, ${message}, ${stack}, ${path}, ${ctx.method ?? null})
        on conflict (fingerprint) do update set
          count = error_events.count + 1,
          last_seen = now(),
          stack = coalesce(excluded.stack, error_events.stack),
          resolved = false
        returning count, resolved`),
    );
    const count = Number(rows[0]?.count ?? 1);
    if (ALERT_AT.has(count)) {
      await alert(`🚨 ThaiPrompt error (${ctx.source}) ×${count}\n${ctx.method ?? ""} ${path ?? ""}\n${message}`);
    }
  } catch (inner) {
    console.error("[error-event] failed to record", inner);
  }
}

export async function listErrors(opts: { includeResolved?: boolean; limit?: number } = {}) {
  const db = await getDb();
  const q = db
    .select({
      id: errorEvents.id,
      source: errorEvents.source,
      message: errorEvents.message,
      stack: errorEvents.stack,
      path: errorEvents.path,
      method: errorEvents.method,
      count: errorEvents.count,
      resolved: errorEvents.resolved,
      firstSeen: errorEvents.firstSeen,
      lastSeen: errorEvents.lastSeen,
    })
    .from(errorEvents);
  const rows = await (opts.includeResolved ? q : q.where(eq(errorEvents.resolved, false)))
    .orderBy(desc(errorEvents.lastSeen))
    .limit(opts.limit ?? 50);
  return rows;
}

export async function errorSummary() {
  const db = await getDb();
  const r = rowsOf<{ open: number; last24h: number }>(
    await db.execute(sql`
      select count(*) filter (where not resolved)::int as open,
             coalesce(sum(count) filter (where last_seen > now() - interval '24 hours'), 0)::int as last24h
      from error_events`),
  );
  return { open: Number(r[0]?.open ?? 0), last24h: Number(r[0]?.last24h ?? 0) };
}

export async function resolveError(id: string, resolved = true) {
  const db = await getDb();
  await db.update(errorEvents).set({ resolved }).where(eq(errorEvents.id, id));
}
