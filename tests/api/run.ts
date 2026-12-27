/**
 * API Test — ยิงคำขอ HTTP จริงไปที่เซิร์ฟเวอร์ แล้วเก็บหลักฐานทุกกรณี (สถานะ เวลา และตัวอย่างคำตอบ)
 *
 * ใช้งาน
 *   npm run test:api                               → ทดสอบเครื่องตัวเอง http://localhost:3000 (ครบทุกกรณี)
 *   npm run test:api -- --base https://thaiprompt.vercel.app --readonly
 *                                                  → ทดสอบเว็บจริง เฉพาะกรณีที่ไม่สร้าง/แก้ข้อมูล
 * ตัวแปรเสริม
 *   DATABASE_URL   ใช้ตั้งบัญชีทดสอบเป็นผู้ดูแล (กลุ่ม ADM) — ไม่มีจะข้ามกลุ่มนี้
 *   ADMIN_BOOTSTRAP_TOKEN  ใช้แทน DATABASE_URL เมื่อทดสอบกับ PGlite (ต้องตรงกับค่าของเซิร์ฟเวอร์)
 *   CRON_SECRET    ทดสอบงานล้างข้อมูลรายวัน — ไม่มีจะข้ามกรณีนั้น
 * เซิร์ฟเวอร์ต้องเปิด ENABLE_DEMO_LOGIN=true จึงจะทดสอบกลุ่มผู้ใช้ (USR) ได้
 *
 * ผลลัพธ์: test-evidence/api/results.json และ test-evidence/api/report.md
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TERMS_VERSION } from "../../lib/terms";

type Who = "guest" | "user" | "admin";
interface Res {
  status: number;
  ms: number;
  headers: Headers;
  json: any;
  text: string;
}
interface Case {
  id: string;
  group: string;
  title: string;
  /** ไม่สร้าง/แก้ข้อมูล → รันกับเว็บจริงได้ */
  readonly?: boolean;
  needs?: "login" | "admin" | "cron";
  run: (t: Tools) => Promise<{ req: string; res: Res; checks: [string, boolean][]; note?: string }>;
}
interface Tools {
  call: (who: Who, method: string, path: string, opt?: { body?: unknown; raw?: Buffer | string; headers?: Record<string, string>; origin?: string | null }) => Promise<Res>;
  state: Record<string, any>;
}

const args = process.argv.slice(2);
const arg = (k: string) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const BASE = (arg("--base") || process.env.API_BASE || "http://localhost:3000").replace(/\/$/, "");
const READONLY = args.includes("--readonly");
const OUT = arg("--out") || join("test-evidence", "api");
const ORIGIN = new URL(BASE).origin;

/* ---------- cookie jar ต่อบทบาท ---------- */
const jars: Record<Who, Map<string, string>> = { guest: new Map(), user: new Map(), admin: new Map() };
const cookieHeader = (who: Who) => [...jars[who]].map(([k, v]) => `${k}=${v}`).join("; ");
function storeCookies(who: Who, h: Headers) {
  const list = (h as any).getSetCookie?.() as string[] | undefined;
  for (const c of list ?? []) {
    const [kv] = c.split(";");
    const i = kv.indexOf("=");
    jars[who].set(kv.slice(0, i).trim(), kv.slice(i + 1).trim());
  }
}

async function call(who: Who, method: string, path: string, opt: { body?: unknown; raw?: Buffer | string; headers?: Record<string, string>; origin?: string | null } = {}): Promise<Res> {
  const headers: Record<string, string> = { "user-agent": "ThaiPrompt-API-Test/1.0", accept: "application/json", ...(opt.headers ?? {}) };
  if (opt.origin !== null && method !== "GET") headers.origin = opt.origin ?? ORIGIN;
  const ck = cookieHeader(who);
  if (ck) headers.cookie = ck;
  let body: BodyInit | undefined;
  if (opt.raw !== undefined) body = opt.raw as BodyInit;
  else if (opt.body !== undefined) {
    body = JSON.stringify(opt.body);
    headers["content-type"] ??= "application/json";
  }
  const t0 = performance.now();
  const r = await fetch(BASE + path, { method, headers, body, redirect: "manual" });
  const text = await r.text();
  const ms = Math.round(performance.now() - t0);
  storeCookies(who, r.headers);
  let json: any = undefined;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: r.status, ms, headers: r.headers, json, text };
}

/** ล็อกอินแบบ Demo ของ NextAuth (credentials) */
async function demoLogin(who: Who, name: string) {
  const c = await call(who, "GET", "/api/auth/csrf");
  if (!c.json?.csrfToken) throw new Error("no csrf token");
  const form = new URLSearchParams({ csrfToken: c.json.csrfToken, name, json: "true", callbackUrl: BASE + "/" });
  const r = await call(who, "POST", "/api/auth/callback/demo", { raw: form.toString(), headers: { "content-type": "application/x-www-form-urlencoded" } });
  const me = await call(who, "GET", "/api/me");
  return { status: r.status, me: me.json };
}

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
// ตัวเลข 6 หลัก: ตัวอักษรสุ่ม (base36) บางครั้งถูกกฎ "ข้อความไม่สื่อความหมาย" จับ ทำให้ผลทดสอบไม่คงที่
const stamp = String(Date.now() % 1_000_000).padStart(6, "0");
// ระบบรวมข้อผิดพลาดที่ต่างกันแค่ตัวเลขเป็นรายการเดียว จึงต้องใช้ตัวอักษรเพื่อให้แยกได้เมื่อรันซ้ำกับฐานข้อมูลเดิม
const errStamp = [...stamp].map((d) => "abcdefghij"[Number(d)]).join("");
// ใส่ชื่อโพสต์ลงในเนื้อหาด้วย เพราะโพสต์ที่เนื้อหาซ้ำกับโพสต์เดิมจะถูกส่งให้ผู้ดูแลตรวจแทนการเผยแพร่
const promptBody = (title: string, body = `คุณคือบรรณาธิการข่าว ช่วยสรุปข่าว [วางข่าว] เรื่อง ${title} ให้เหลือ 3 บรรทัด ห้ามเพิ่มข้อมูลที่ไม่มีในข่าว`) => ({
  type: "prompt",
  title,
  body,
  category: "งาน/เอกสาร",
  aiTag: "ChatGPT",
  professions: ["office"],
  uploadId: null,
});
const ex = (r: Res) => (r.text.length > 160 ? r.text.slice(0, 160) + "…" : r.text);
const S = (r: Res, code: number): [string, boolean] => [`HTTP ${code}`, r.status === code];

/* ---------------- กรณีทดสอบ ---------------- */
const cases: Case[] = [
  // ---------- ระบบ ----------
  { id: "SYS-01", group: "ระบบ", title: "Health check: ฐานข้อมูลตอบสนอง", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/health");
    return { req: "GET /api/health", res: r, checks: [S(r, 200), ["ok = true, db = up", r.json?.ok === true && r.json?.db === "up"], ["ไม่ถูกแคช (no-store)", /no-store/.test(r.headers.get("cache-control") ?? "")]] };
  } },
  { id: "SYS-02", group: "ระบบ", title: "Security headers ครบบนหน้าแรก", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/", { headers: { accept: "text/html" } });
    const h = (k: string) => r.headers.get(k) ?? "";
    return { req: "GET /", res: { ...r, text: [...["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"].map((k) => `${k}: ${h(k).slice(0, 60)}`)].join("\n") }, checks: [
      S(r, 200),
      ["Content-Security-Policy มี frame-ancestors 'none'", /frame-ancestors 'none'/.test(h("content-security-policy"))],
      ["X-Frame-Options = DENY", h("x-frame-options") === "DENY"],
      ["X-Content-Type-Options = nosniff", h("x-content-type-options") === "nosniff"],
      ["Referrer-Policy ตั้งค่าแล้ว", !!h("referrer-policy")],
      ["Permissions-Policy ปิดกล้อง/ไมค์", /camera=\(\)/.test(h("permissions-policy"))],
    ] };
  } },

  // ---------- อ่านข้อมูล (ไม่ต้องล็อกอิน) ----------
  { id: "READ-01", group: "อ่านข้อมูล", title: "ฟีดหน้าแรก (ยอดนิยม) คืนโพสต์ไม่เกิน 12 รายการ", readonly: true, run: async ({ call, state }) => {
    const r = await call("guest", "GET", "/api/posts?tab=all&sort=popular&limit=12");
    state.firstPost = r.json?.items?.[0]?.id;
    return { req: "GET /api/posts?sort=popular&limit=12", res: r, checks: [S(r, 200), ["items เป็น array 1–12 รายการ", Array.isArray(r.json?.items) && r.json.items.length > 0 && r.json.items.length <= 12], ["ทุกโพสต์มีสถานะเผยแพร่ (ไม่หลุดโพสต์รอตรวจ)", (r.json?.items ?? []).every((p: any) => !p.status || p.status === "published")]] };
  } },
  { id: "READ-02", group: "อ่านข้อมูล", title: "เรียงตามใหม่ล่าสุด", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?sort=new&limit=5");
    return { req: "GET /api/posts?sort=new&limit=5", res: r, checks: [S(r, 200), ["ได้ไม่เกิน 5 รายการ", (r.json?.items?.length ?? 99) <= 5]] };
  } },
  { id: "READ-03", group: "อ่านข้อมูล", title: "เรียงตามคะแนน", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?sort=rating&limit=5");
    return { req: "GET /api/posts?sort=rating", res: r, checks: [S(r, 200)] };
  } },
  { id: "READ-04", group: "อ่านข้อมูล", title: "ค้นหาภาษาไทย 'สรุป'", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?q=" + encodeURIComponent("สรุป") + "&limit=10");
    return { req: "GET /api/posts?q=สรุป", res: r, checks: [S(r, 200), ["พบผลลัพธ์อย่างน้อย 1 รายการ", (r.json?.items?.length ?? 0) > 0]] };
  } },
  { id: "READ-15", group: "อ่านข้อมูล", title: "ค้นหาคำที่ไม่ติดกัน และสะกดได้ทั้ง แคปชัน/แคปชั่น", readonly: true, run: async ({ call }) => {
    const find = (q: string) => call("guest", "GET", `/api/posts?tab=all&q=${encodeURIComponent(q)}&sort=popular`);
    const [res, other, apart] = [await find("แคปชั่นขายของ"), await find("แคปชันขายของ"), await find("สรุปประชุม")];
    const ids = (r: Res) => (r.json?.items ?? []).map((p: any) => p.id).join();
    return { req: "GET /api/posts?q=แคปชั่นขายของ", res, checks: [["พบโพสต์", !!ids(res)], ["สะกดอีกแบบได้ผลเดียวกัน", ids(res) === ids(other)], ["สรุปประชุม พบโพสต์สรุปรายงานการประชุม", !!ids(apart)]] };
  } },
  { id: "READ-16", group: "อ่านข้อมูล", title: "ค้นหาแล้วไม่ตรงทุกคำ → คืนโพสต์ใกล้เคียงและบอกว่าใกล้เคียง", readonly: true, run: async ({ call }) => {
    const res = await call("guest", "GET", `/api/posts?tab=all&q=${encodeURIComponent("เขียนอีเมลลูกค้า")}&sort=popular`);
    return { req: "GET /api/posts?q=เขียนอีเมลลูกค้า", res, checks: [["HTTP 200", res.status === 200], ["มีโพสต์", res.json?.items?.length > 0], ["approx = true", res.json?.approx === true]] };
  } },
  { id: "READ-05", group: "อ่านข้อมูล", title: "กรองตามอาชีพ (ครู)", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?profession=teacher&limit=10");
    return { req: "GET /api/posts?profession=teacher", res: r, checks: [S(r, 200)] };
  } },
  { id: "READ-06", group: "อ่านข้อมูล", title: "แบ่งหน้า: หน้าที่ 2 ไม่ซ้ำหน้าแรก", readonly: true, run: async ({ call }) => {
    const a = await call("guest", "GET", "/api/posts?sort=new&limit=6");
    const b = await call("guest", "GET", `/api/posts?sort=new&limit=6&cursor=${a.json?.nextCursor ?? 6}`);
    const ids = new Set((a.json?.items ?? []).map((p: any) => p.id));
    return { req: "GET /api/posts?cursor=…", res: b, checks: [S(b, 200), ["ไม่มีโพสต์ซ้ำระหว่างหน้า", (b.json?.items ?? []).every((p: any) => !ids.has(p.id))]] };
  } },
  { id: "READ-07", group: "อ่านข้อมูล", title: "รายละเอียดโพสต์", readonly: true, run: async ({ call, state }) => {
    const id = state.firstPost ?? "p1";
    const r = await call("guest", "GET", `/api/posts/${id}`);
    return { req: `GET /api/posts/${id}`, res: r, checks: [S(r, 200), ["id ตรงกัน", r.json?.id === id]] };
  } },
  { id: "READ-08", group: "อ่านข้อมูล", title: "โพสต์ที่ไม่มีอยู่ → 404", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts/not-exist-zz");
    return { req: "GET /api/posts/not-exist-zz", res: r, checks: [S(r, 404), ["ข้อความภาษาไทย", /[ก-๙]/.test(r.json?.message ?? "")]] };
  } },
  { id: "READ-09", group: "อ่านข้อมูล", title: "ความคิดเห็นของโพสต์", readonly: true, run: async ({ call, state }) => {
    const r = await call("guest", "GET", `/api/posts/${state.firstPost ?? "p1"}/comments`);
    return { req: "GET /api/posts/:id/comments", res: r, checks: [S(r, 200), ["เป็น array", Array.isArray(r.json)]] };
  } },
  { id: "READ-10", group: "อ่านข้อมูล", title: "อันดับรายสัปดาห์และตลอดกาล", readonly: true, run: async ({ call }) => {
    const a = await call("guest", "GET", "/api/leaderboard?period=week");
    const b = await call("guest", "GET", "/api/leaderboard?period=all");
    return { req: "GET /api/leaderboard?period=week|all", res: b, checks: [S(a, 200), S(b, 200), ["ไม่มีบัญชีระบบในอันดับ", !(b.json ?? []).some((u: any) => u.handle === "thaiprompt")]] };
  } },
  { id: "READ-11", group: "อ่านข้อมูล", title: "โปรไฟล์สาธารณะ @thaiprompt", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/users/thaiprompt");
    return { req: "GET /api/users/thaiprompt", res: r, checks: [S(r, 200), ["handle ถูกต้อง", r.json?.user?.handle === "thaiprompt" || r.json?.handle === "thaiprompt"]] };
  } },
  { id: "READ-12", group: "อ่านข้อมูล", title: "โปรไฟล์ที่ไม่มีอยู่ → 404", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/users/nobody_" + stamp);
    return { req: "GET /api/users/nobody_…", res: r, checks: [S(r, 404)] };
  } },
  { id: "READ-13", group: "อ่านข้อมูล", title: "รายการรางวัล", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/rewards");
    return { req: "GET /api/rewards", res: r, checks: [S(r, 200)] };
  } },
  { id: "READ-14", group: "อ่านข้อมูล", title: "ผู้เยี่ยมชม /api/me → null", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/me");
    return { req: "GET /api/me (guest)", res: r, checks: [S(r, 200), ["คืนค่า null", r.json === null]] };
  } },

  // ---------- ตรวจข้อมูลเข้า ----------
  { id: "VAL-01", group: "ตรวจข้อมูลเข้า", title: "limit เกิน 30 → 400", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?limit=500");
    return { req: "GET /api/posts?limit=500", res: r, checks: [S(r, 400), ["error = invalid", r.json?.error === "invalid"]] };
  } },
  { id: "VAL-02", group: "ตรวจข้อมูลเข้า", title: "cursor ติดลบ → 400", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?cursor=-5");
    return { req: "GET /api/posts?cursor=-5", res: r, checks: [S(r, 400)] };
  } },
  { id: "VAL-03", group: "ตรวจข้อมูลเข้า", title: "คำค้นแบบ SQL injection ไม่ทำให้ระบบผิดพลาด", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?q=" + encodeURIComponent("' OR 1=1; DROP TABLE posts; --"));
    return { req: "GET /api/posts?q=' OR 1=1; DROP TABLE posts; --", res: r, checks: [S(r, 200), ["ไม่พบผลลัพธ์ปลอม (ใช้ parameterized query)", (r.json?.items?.length ?? 0) === 0]] };
  } },
  { id: "VAL-04", group: "ตรวจข้อมูลเข้า", title: "รูปที่ไม่มีอยู่ → 404", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/images/nope" + stamp);
    return { req: "GET /api/images/nope…", res: r, checks: [S(r, 404)] };
  } },

  // ---------- ความปลอดภัย ----------
  { id: "SEC-01", group: "ความปลอดภัย", title: "CSRF: POST ไม่มี Origin → 403", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "POST", "/api/posts", { body: promptBody("x"), origin: null });
    return { req: "POST /api/posts (ไม่มี Origin)", res: r, checks: [S(r, 403)] };
  } },
  { id: "SEC-02", group: "ความปลอดภัย", title: "CSRF: POST จากเว็บอื่น → 403", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "POST", "/api/posts/p1/rate", { body: { stars: 5 }, origin: "https://evil.example" });
    return { req: "POST /api/posts/p1/rate (Origin: evil.example)", res: r, checks: [S(r, 403)] };
  } },
  { id: "SEC-03", group: "ความปลอดภัย", title: "ยังไม่ล็อกอินสร้างโพสต์ → 401", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "POST", "/api/posts", { body: promptBody("ทดสอบไม่ล็อกอิน") });
    return { req: "POST /api/posts (guest)", res: r, checks: [S(r, 401), ["error = unauthorized", r.json?.error === "unauthorized"]] };
  } },
  { id: "SEC-04", group: "ความปลอดภัย", title: "ยังไม่ล็อกอินให้ดาว → 401", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "POST", "/api/posts/p1/rate", { body: { stars: 5 } });
    return { req: "POST /api/posts/p1/rate (guest)", res: r, checks: [S(r, 401)] };
  } },
  { id: "SEC-05", group: "ความปลอดภัย", title: "ยังไม่ล็อกอินอัปโหลดรูป → 401", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "POST", "/api/upload", { raw: PNG, headers: { "content-type": "application/octet-stream" } });
    return { req: "POST /api/upload (guest)", res: r, checks: [S(r, 401)] };
  } },
  { id: "SEC-06", group: "ความปลอดภัย", title: "ยังไม่ล็อกอินเข้า API ผู้ดูแล → 401", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/admin/queue");
    return { req: "GET /api/admin/queue (guest)", res: r, checks: [S(r, 401)] };
  } },
  { id: "SEC-07", group: "ความปลอดภัย", title: "เรียกงาน Cron โดยไม่มีรหัส → 401", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/cron/maintenance", { headers: { authorization: "Bearer wrong-secret-0000000" } });
    return { req: "GET /api/cron/maintenance (รหัสผิด)", res: r, checks: [S(r, 401)] };
  } },
  { id: "SEC-08", group: "ความปลอดภัย", title: "Bootstrap ผู้ดูแลโดยไม่ล็อกอิน → 401", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "POST", "/api/admin/bootstrap", { body: { token: "guess-guess-guess" } });
    return { req: "POST /api/admin/bootstrap (guest)", res: r, checks: [S(r, 401)] };
  } },

  // ---------- ผู้ใช้ (ต้องล็อกอิน Demo) ----------
  { id: "USR-01", group: "ผู้ใช้", title: "ล็อกอิน (Demo) แล้วได้เซสชัน และต้องยอมรับเงื่อนไขก่อน", needs: "login", run: async ({ state }) => {
    const r = await demoLogin("user", `apitest-${stamp}`);
    state.user = r.me;
    const res = await call("user", "GET", "/api/me");
    return { req: "POST /api/auth/callback/demo → GET /api/me", res, checks: [S(res, 200), ["ได้ข้อมูลผู้ใช้ (มี id และ handle)", !!res.json?.id && !!res.json?.handle], ["termsAccepted = false (ต้องยอมรับเงื่อนไขก่อน)", res.json?.termsAccepted === false], ["ไม่มีอีเมลในข้อมูลผู้ใช้", !/@/.test(JSON.stringify(res.json ?? {}).replace(/"image":"[^"]*"/, ""))]] };
  } },
  { id: "USR-02", group: "ผู้ใช้", title: "ยังไม่ยอมรับเงื่อนไข สร้างโพสต์ไม่ได้ → 403", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts", { body: promptBody(`ทดสอบก่อนยอมรับ ${stamp}`) });
    return { req: "POST /api/posts (ยังไม่ยอมรับเงื่อนไข)", res: r, checks: [S(r, 403), ["error = terms_required", r.json?.error === "terms_required"]] };
  } },
  { id: "USR-03", group: "ผู้ใช้", title: "ยอมรับเงื่อนไขและตั้งอาชีพ", needs: "login", run: async ({ call }) => {
    const r = await call("user", "PATCH", "/api/me", { body: { acceptTerms: true, profession: "office" } });
    return { req: "PATCH /api/me {acceptTerms:true}", res: r, checks: [S(r, 200)] };
  } },
  { id: "USR-04", group: "ผู้ใช้", title: "สร้างโพสต์ปกติ → เผยแพร่ทันที", needs: "login", run: async ({ call, state }) => {
    const r = await call("user", "POST", "/api/posts", { body: promptBody(`สรุปข่าวให้อ่านง่าย ${stamp}`) });
    state.myPost = r.json?.id;
    return { req: "POST /api/posts", res: r, checks: [S(r, 201), ["status = published", r.json?.status === "published"], ["ผลคัดกรอง = allow", r.json?.moderation?.decision === "allow"]] };
  } },
  { id: "USR-05", group: "ผู้ใช้", title: "ส่งโพสต์ซ้ำ → คืนโพสต์เดิม ไม่สร้างใหม่", needs: "login", run: async ({ call, state }) => {
    const r = await call("user", "POST", "/api/posts", { body: promptBody(`สรุปข่าวให้อ่านง่าย ${stamp}`) });
    return { req: "POST /api/posts (ซ้ำ)", res: r, checks: [["HTTP 201", r.status === 201], ["duplicate = true", r.json?.duplicate === true], ["id เดิม", r.json?.id === state.myPost]] };
  } },
  { id: "USR-06", group: "ผู้ใช้", title: "โพสต์มีเบอร์โทร (PII) → รอผู้ดูแลตรวจ", needs: "login", run: async ({ call, state }) => {
    const r = await call("user", "POST", "/api/posts", { body: promptBody(`ร่างข้อความติดต่อลูกค้า ${stamp}`, "คุณคือแอดมินร้าน ช่วยร่างข้อความถึงลูกค้า โทรกลับที่ 0812345678 ห้ามใช้คำหยาบ") });
    state.pendingPost = r.json?.id;
    return { req: "POST /api/posts (มีเบอร์โทร)", res: r, checks: [S(r, 201), ["status = pending", r.json?.status === "pending"], ["เหตุผลคือ pii", JSON.stringify(r.json?.moderation ?? {}).includes("pii")]] };
  } },
  { id: "USR-07", group: "ผู้ใช้", title: "โพสต์โฆษณาพนัน → บล็อก 422 ไม่บันทึก", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts", { body: promptBody(`โปรโมชัน ${stamp}`, "คุณคือแอดมิน เขียนโฆษณาสล็อตเว็บตรง ฝากถอนออโต้ ให้คนสมัคร") });
    return { req: "POST /api/posts (โฆษณาพนัน)", res: r, checks: [S(r, 422), ["error = blocked", r.json?.error === "blocked"], ["แจ้งเหตุผลภาษาไทย", /การพนัน|พนัน/.test(r.json?.message ?? "")]] };
  } },
  { id: "USR-08", group: "ผู้ใช้", title: "ชื่อโพสต์สั้นเกิน → 400 พร้อมระบุช่อง", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts", { body: promptBody("ก") });
    return { req: "POST /api/posts {title:'ก'}", res: r, checks: [S(r, 400), ["field = title", r.json?.field === "title"]] };
  } },
  { id: "RL-01", group: "จำกัดอัตรา", title: "โพสต์เกิน 5 ครั้งใน 10 นาที → 429", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts", { body: promptBody(`โพสต์ที่หก ${stamp}`) });
    return { req: "POST /api/posts (ครั้งที่ 6)", res: r, checks: [S(r, 429), ["error = rate_limited", r.json?.error === "rate_limited"]] };
  } },
  { id: "USR-09", group: "ผู้ใช้", title: "body ใหญ่เกิน 64 KB → 413", needs: "login", run: async ({ call }) => {
    const r = await call("user", "PATCH", "/api/me", { raw: JSON.stringify({ bio: "ก".repeat(70_000) }), headers: { "content-type": "application/json" } });
    return { req: "PATCH /api/me (70 KB)", res: r, checks: [S(r, 413)] };
  } },
  { id: "USR-10", group: "ผู้ใช้", title: "JSON ผิดรูปแบบ → 400", needs: "login", run: async ({ call }) => {
    const r = await call("user", "PATCH", "/api/me", { raw: "{not json", headers: { "content-type": "application/json" } });
    return { req: "PATCH /api/me '{not json'", res: r, checks: [S(r, 400)] };
  } },
  { id: "USR-11", group: "ผู้ใช้", title: "ให้ 5 ดาวโพสต์ของคนอื่น", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts/p1/rate", { body: { stars: 5 } });
    return { req: "POST /api/posts/p1/rate {stars:5}", res: r, checks: [S(r, 200), ["myRating = 5", r.json?.myRating === 5]] };
  } },
  { id: "USR-12", group: "ผู้ใช้", title: "ดาวนอกช่วง 1–5 → 400", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts/p1/rate", { body: { stars: 9 } });
    return { req: "POST /api/posts/p1/rate {stars:9}", res: r, checks: [S(r, 400)] };
  } },
  { id: "USR-13", group: "ผู้ใช้", title: "ให้ดาวโพสต์ตัวเองไม่ได้ → 400", needs: "login", run: async ({ call, state }) => {
    const r = await call("user", "POST", `/api/posts/${state.myPost}/rate`, { body: { stars: 5 } });
    return { req: "POST /api/posts/:myPost/rate", res: r, checks: [S(r, 400)] };
  } },
  { id: "USR-14", group: "ผู้ใช้", title: "บันทึก/ยกเลิกบันทึก (toggle)", needs: "login", run: async ({ call }) => {
    const a = await call("user", "POST", "/api/posts/p1/bookmark", { body: {} });
    const b = await call("user", "POST", "/api/posts/p1/bookmark", { body: {} });
    return { req: "POST /api/posts/p1/bookmark ×2", res: b, checks: [S(a, 200), ["ครั้งแรก bookmarked = true", a.json?.bookmarked === true], ["ครั้งที่สอง bookmarked = false", b.json?.bookmarked === false]] };
  } },
  { id: "USR-25", group: "ผู้ใช้", title: "กดบันทึกซ้ำแบบระบุผลที่ต้องการ → ยังบันทึกอยู่", needs: "login", run: async ({ call }) => {
    const a = await call("user", "POST", "/api/posts/p3/bookmark", { body: { saved: true } });
    const b = await call("user", "POST", "/api/posts/p3/bookmark", { body: { saved: true } });
    const c = await call("user", "POST", "/api/posts/p3/bookmark", { body: { saved: false } });
    const bad = await call("user", "POST", "/api/posts/p3/bookmark", { body: { saved: "yes" } });
    return { req: "POST /api/posts/p3/bookmark {saved}", res: b, checks: [S(a, 200), ["บันทึกสองครั้งยังเป็น true", a.json?.bookmarked === true && b.json?.bookmarked === true], ["เอาออกแล้วเป็น false", c.json?.bookmarked === false], ["ค่าผิดชนิด → 400", bad.status === 400]] };
  } },
  { id: "USR-15", group: "ผู้ใช้", title: "คัดลอกซ้ำในวันเดียวนับครั้งเดียว", needs: "login", run: async ({ call }) => {
    const a = await call("user", "POST", "/api/posts/p2/copy", { body: {} });
    const b = await call("user", "POST", "/api/posts/p2/copy", { body: {} });
    return { req: "POST /api/posts/p2/copy ×2", res: b, checks: [S(a, 200), ["ครั้งแรก counted = true", a.json?.counted === true], ["ครั้งที่สอง counted = false", b.json?.counted === false]] };
  } },
  { id: "USR-16", group: "ผู้ใช้", title: "แสดงความคิดเห็น", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts/p1/comments", { body: { text: "ใช้แล้วดีมากครับ ขอบคุณ" } });
    return { req: "POST /api/posts/p1/comments", res: r, checks: [S(r, 201)] };
  } },
  { id: "USR-17", group: "ผู้ใช้", title: "ความคิดเห็นมีเลขบัตรประชาชน → ซ่อนรอตรวจ", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts/p1/comments", { body: { text: "ติดต่อผมได้ เลขบัตร 1101700230708" } });
    return { req: "POST /api/posts/p1/comments (มีเลขบัตร)", res: r, checks: [S(r, 201), ["status = pending", r.json?.status === "pending" || JSON.stringify(r.json).includes("pending")]] };
  } },
  { id: "USR-18", group: "ผู้ใช้", title: "รายงานโพสต์", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/posts/p3/report", { body: { reason: "spam", detail: "ทดสอบระบบรายงาน" } });
    return { req: "POST /api/posts/p3/report", res: r, checks: [["HTTP 200/201", r.status === 200 || r.status === 201]] };
  } },
  { id: "USR-19", group: "ผู้ใช้", title: "ติดตามผู้ใช้", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/users/thaiprompt/follow", { body: {} });
    return { req: "POST /api/users/thaiprompt/follow", res: r, checks: [S(r, 200), ["following = true", r.json?.following === true]] };
  } },
  { id: "USR-20", group: "ผู้ใช้", title: "โหมดฝึก: ตรวจคะแนนที่เซิร์ฟเวอร์", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/practice", { body: { kind: "task", taskId: "t1", answer: "คุณคือแอดมินร้าน ช่วยเขียนประกาศสำหรับลูกค้า [ข้อมูลร้าน] ไม่เกิน 5 บรรทัด ห้ามใช้คำหยาบ" } });
    return { req: "POST /api/practice", res: r, checks: [S(r, 200), ["มีคะแนน score/total", typeof r.json?.score === "number" && r.json?.total > 0]] };
  } },
  { id: "USR-21", group: "ผู้ใช้", title: "อัปโหลดรูป PNG จริง", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/upload", { raw: PNG, headers: { "content-type": "application/octet-stream" } });
    return { req: "POST /api/upload (PNG 1×1)", res: r, checks: [S(r, 201), ["ได้ id และ url", !!r.json?.id && !!r.json?.url]] };
  } },
  { id: "USR-22", group: "ผู้ใช้", title: "อัปโหลดไฟล์ปลอมนามสกุลรูป → 400", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/upload", { raw: Buffer.from("<svg onload=alert(1)>fake image content here</svg>"), headers: { "content-type": "image/png" } });
    return { req: "POST /api/upload (SVG ปลอม)", res: r, checks: [S(r, 400)] };
  } },
  { id: "USR-23", group: "ผู้ใช้", title: "ผู้ใช้ทั่วไปเข้า API ผู้ดูแล → 403", needs: "login", run: async ({ call }) => {
    const r = await call("user", "GET", "/api/admin/queue");
    return { req: "GET /api/admin/queue (user)", res: r, checks: [S(r, 403)] };
  } },
  { id: "USR-24", group: "ผู้ใช้", title: "รายงานข้อผิดพลาดจากเบราว์เซอร์", needs: "login", run: async ({ call }) => {
    const r = await call("user", "POST", "/api/client-errors", { body: { message: `TypeError: api-test ${errStamp}`, path: "/test" } });
    return { req: "POST /api/client-errors", res: r, checks: [S(r, 202), ["ok = true", r.json?.ok === true]] };
  } },

  { id: "SYS-03", group: "ระบบ", title: "คำขอที่มีอักขระต้องห้าม (NUL) → 400 ไม่ใช่ระบบขัดข้อง", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?q=a%00b");
    const u = await call("guest", "GET", "/api/users/%00");
    return { req: "GET /api/posts?q=a%00b", res: r, checks: [S(r, 400), ["ชื่อผู้ใช้ก็ตอบ 400", u.status === 400]] };
  } },
  { id: "SYS-04", group: "ระบบ", title: "saved=false ได้รายการปกติ ไม่ใช่รายการที่บันทึก", readonly: true, run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/posts?saved=false&limit=2");
    return { req: "GET /api/posts?saved=false&limit=2", res: r, checks: [S(r, 200), ["ได้ 2 โพสต์", r.json?.items?.length === 2]] };
  } },
  // ---------- ผู้ดูแล ----------
  { id: "ADM-01", group: "ผู้ดูแล", title: "คิวตรวจมีโพสต์ที่ติด PII", needs: "admin", run: async ({ call, state }) => {
    const r = await call("admin", "GET", "/api/admin/queue");
    return { req: "GET /api/admin/queue (admin)", res: { ...r, text: `pending: ${r.json?.pending?.length}` }, checks: [S(r, 200), ["พบโพสต์ของ USR-06", (r.json?.pending ?? []).some((p: any) => p.id === state.pendingPost)]] };
  } },
  { id: "ADM-02", group: "ผู้ดูแล", title: "อนุมัติโพสต์ → เผยแพร่", needs: "admin", run: async ({ call, state }) => {
    const r = await call("admin", "POST", `/api/admin/posts/${state.pendingPost}`, { body: { action: "approve" } });
    const g = await call("guest", "GET", `/api/posts/${state.pendingPost}`);
    return { req: "POST /api/admin/posts/:id {approve}", res: r, checks: [S(r, 200), ["ผู้เยี่ยมชมเห็นโพสต์แล้ว", g.status === 200]] };
  } },
  { id: "ADM-03", group: "ผู้ดูแล", title: "ระบบแจ้งเตือนข้อผิดพลาดเห็นรายการจาก USR-24", needs: "admin", run: async ({ call }) => {
    const r = await call("admin", "GET", "/api/admin/errors");
    return { req: "GET /api/admin/errors", res: { ...r, text: `items: ${r.json?.items?.length}, open: ${r.json?.summary?.open}` }, checks: [S(r, 200), ["พบข้อผิดพลาดที่ส่งมา", (r.json?.items ?? []).some((e: any) => String(e.message).includes(errStamp))]] };
  } },
  { id: "ADM-04", group: "ผู้ดูแล", title: "รันงานบำรุงรักษาเอง", needs: "admin", run: async ({ call }) => {
    const r = await call("admin", "POST", "/api/admin/maintenance", { body: {} });
    return { req: "POST /api/admin/maintenance", res: r, checks: [S(r, 200), ["มีผลสรุปจำนวนแถวที่ล้าง", typeof r.json?.rateLimitsDeleted === "number"]] };
  } },
  { id: "ADM-05", group: "ผู้ดูแล", title: "Vercel Cron พร้อมรหัสถูกต้อง", needs: "cron", run: async ({ call }) => {
    const r = await call("guest", "GET", "/api/cron/maintenance", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
    return { req: "GET /api/cron/maintenance (รหัสถูก)", res: r, checks: [S(r, 200), ["ok = true", r.json?.ok === true]] };
  } },
];

/* ---------------- ตัวรัน ---------------- */
async function promoteAdmin() {
  const url = process.env.DATABASE_URL;
  if (!url && process.env.ADMIN_BOOTSTRAP_TOKEN) {
    // ฐานข้อมูลในเครื่อง (PGlite) ต่อจากภายนอกไม่ได้ → ตั้งผู้ดูแลผ่าน API ด้วยรหัสทดสอบเดียวกับที่เปิดเซิร์ฟเวอร์
    await demoLogin("admin", `apiadmin-${stamp}`);
    await call("admin", "PATCH", "/api/me", { body: { acceptTerms: true } });
    return (await call("admin", "POST", "/api/admin/bootstrap", { body: { token: process.env.ADMIN_BOOTSTRAP_TOKEN } })).status === 200;
  }
  if (!url) return false;
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { max: 1, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require", onnotice: () => {} });
  const name = `apiadmin-${stamp}`;
  await demoLogin("admin", name);
  await sql`update users set role = 'admin', terms_accepted_at = now(), terms_version = ${TERMS_VERSION} where provider = 'demo' and name = ${name}`;
  await sql.end();
  await call("admin", "PATCH", "/api/me", { body: { acceptTerms: true } });
  return true;
}

async function main() {
  console.log(`API Test → ${BASE}${READONLY ? " (อ่านอย่างเดียว)" : ""}`);
  const state: Record<string, any> = {};
  const results: any[] = [];
  let loginOk = false;
  let adminOk = false;
  if (!READONLY) {
    const csrf = await call("guest", "GET", "/api/auth/providers");
    loginOk = !!csrf.json?.demo;
    if (!loginOk) console.log("  ! เซิร์ฟเวอร์ไม่ได้เปิด ENABLE_DEMO_LOGIN → ข้ามกลุ่มผู้ใช้");
  }
  for (const c of cases) {
    const skip =
      (READONLY && !c.readonly) ||
      (c.needs === "login" && !loginOk) ||
      (c.needs === "admin" && !adminOk) ||
      (c.needs === "cron" && !process.env.CRON_SECRET);
    if (skip) {
      results.push({ id: c.id, group: c.group, title: c.title, result: "SKIP" });
      continue;
    }
    try {
      const { req, res, checks } = await c.run({ call, state });
      const pass = checks.every(([, ok]) => ok);
      results.push({ id: c.id, group: c.group, title: c.title, request: req, status: res.status, ms: res.ms, checks: checks.map(([name, ok]) => ({ name, ok })), response: ex(res), result: pass ? "PASS" : "FAIL" });
      console.log(`  ${pass ? "✓" : "✗"} ${c.id} ${c.title} — HTTP ${res.status} ${res.ms} ms`);
      if (!pass) for (const [n, ok] of checks) if (!ok) console.log(`      ✗ ${n} | ${ex(res)}`);
    } catch (e) {
      const cause = (e as { cause?: { code?: string; message?: string } }).cause;
      const error = (e as Error).message + (cause ? ` (${cause.code ?? ""} ${cause.message ?? ""})` : "");
      results.push({ id: c.id, group: c.group, title: c.title, result: "FAIL", error });
      console.log(`  ✗ ${c.id} ${c.title} — ${error}`);
    }
    if (c.id === "USR-24" && !READONLY) adminOk = await promoteAdmin().catch(() => false);
  }

  const n = (r: string) => results.filter((x) => x.result === r).length;
  const timed = results.filter((x) => typeof x.ms === "number").map((x) => x.ms).sort((a, b) => a - b);
  const p = (q: number) => (timed.length ? timed[Math.min(timed.length - 1, Math.floor(q * timed.length))] : 0);
  const summary = { base: BASE, readonly: READONLY, startedAt: new Date().toISOString(), total: results.length, pass: n("PASS"), fail: n("FAIL"), skip: n("SKIP"), medianMs: p(0.5), p95Ms: p(0.95) };
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "results.json"), JSON.stringify({ summary, results }, null, 2));

  const md: string[] = [];
  md.push(`# ผลการทดสอบ API`, "", `- เป้าหมาย: ${BASE}${READONLY ? " (อ่านอย่างเดียว)" : ""}`, `- เวลา: ${new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}`, `- ผล: **ผ่าน ${summary.pass}** · ไม่ผ่าน ${summary.fail} · ข้าม ${summary.skip} จาก ${summary.total} กรณี`, `- เวลาตอบสนอง: มัธยฐาน ${summary.medianMs} ms · p95 ${summary.p95Ms} ms`, "");
  md.push("| รหัส | กลุ่ม | กรณีทดสอบ | คำขอ | HTTP | ms | ผล |", "|---|---|---|---|---|---|---|");
  for (const r of results) md.push(`| ${r.id} | ${r.group} | ${r.title} | ${(r.request ?? "").replace(/\|/g, "\\|")} | ${r.status ?? ""} | ${r.ms ?? ""} | ${r.result === "PASS" ? "✅ ผ่าน" : r.result === "FAIL" ? "❌ ไม่ผ่าน" : "⏭️ ข้าม"} |`);
  md.push("", "## รายละเอียดการตรวจแต่ละกรณี", "");
  for (const r of results.filter((x) => x.checks)) {
    md.push(`**${r.id} ${r.title}** — \`${r.request}\``);
    for (const c of r.checks) md.push(`- ${c.ok ? "✅" : "❌"} ${c.name}`);
    md.push("", "```", r.response, "```", "");
  }
  writeFileSync(join(OUT, "report.md"), md.join("\n"));
  console.log(`\nผ่าน ${summary.pass} / ไม่ผ่าน ${summary.fail} / ข้าม ${summary.skip} → ${join(OUT, "report.md")}`);
  if (summary.fail) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
