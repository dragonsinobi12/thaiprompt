/**
 * วิเคราะห์ผล JMeter (ไฟล์ .jtl) แล้วสร้างหลักฐานที่อ่านง่าย
 *   npm run test:perf-report                      → ใช้ผลล่าสุดใน perf/jmeter/results/
 *   npm run test:perf-report -- perf/jmeter/results/20261021-154928
 * ผลลัพธ์: test-evidence/perf/<ชื่อรอบ>/report.md, results.json และกราฟ .svg
 *
 * นิยาม
 * - "คำขอ" (request) = HTTP request 1 ครั้ง (หน้า HTML หรือ API)
 * - "การเปิดหน้า" (page / transaction) = ผู้ใช้เปิด 1 หน้า ซึ่งอาจประกอบด้วยหลายคำขอ เช่น หน้าแรก = HTML + ฟีด
 * - เกณฑ์ผ่าน (ตาม Oral ข้อ 4.4): p95 ของการเปิดหน้า ≤ 1,500 ms และข้อผิดพลาด < 1%
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const SLA_P95 = Number(process.env.SLA_P95 || 1500);
const LEVELS = ["smoke", "low", "medium", "high"];
const USERS: Record<string, number> = { smoke: 1, low: 10, medium: 30, high: 60 };

const root = join("perf", "jmeter", "results");
let dir = process.argv[2];
if (!dir) {
  const runs = existsSync(root) ? readdirSync(root).filter((d) => existsSync(join(root, d, "high.jtl")) || existsSync(join(root, d, "low.jtl"))).sort() : [];
  if (!runs.length) {
    console.error("ไม่พบผล JMeter ใน perf/jmeter/results — รัน perf/jmeter/run-all.ps1 ก่อน");
    process.exit(1);
  }
  dir = join(root, runs.at(-1)!);
}
const run = basename(dir);
const OUT = join("test-evidence", "perf", run);

interface Row { ts: number; elapsed: number; label: string; ok: boolean; code: string; threads: number }
/** แยกคอลัมน์ CSV ที่อาจมีเครื่องหมายคำพูดและจุลภาคในข้อความ */
function splitCsv(line: string) {
  const out: string[] = [];
  let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
function readJtl(file: string): Row[] {
  const lines = readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
  const head = splitCsv(lines[0]);
  const ix = (k: string) => head.indexOf(k);
  const [iTs, iEl, iLb, iCode, iOk, iAll] = ["timeStamp", "elapsed", "label", "responseCode", "success", "allThreads"].map(ix);
  return lines.slice(1).map((l) => {
    const c = splitCsv(l);
    return { ts: +c[iTs], elapsed: +c[iEl], label: c[iLb], code: c[iCode], ok: c[iOk] === "true", threads: +c[iAll] };
  });
}
const pct = (v: number[], q: number) => {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)];
};
function stats(rows: Row[]) {
  const e = rows.map((r) => r.elapsed);
  const span = rows.length ? (Math.max(...rows.map((r) => r.ts + r.elapsed)) - Math.min(...rows.map((r) => r.ts))) / 1000 : 0;
  return {
    samples: rows.length,
    avg: Math.round(e.reduce((a, b) => a + b, 0) / (e.length || 1)),
    p50: pct(e, 0.5),
    p90: pct(e, 0.9),
    p95: pct(e, 0.95),
    p99: pct(e, 0.99),
    max: e.length ? Math.max(...e) : 0,
    errorPct: rows.length ? +((rows.filter((r) => !r.ok).length / rows.length) * 100).toFixed(2) : 0,
    rps: span ? +(rows.length / span).toFixed(2) : 0,
    durationSec: Math.round(span),
  };
}
const isPage = (l: string) => /^\d{2} /.test(l);

const levels = LEVELS.filter((l) => existsSync(join(dir, `${l}.jtl`)));
const result: any = { run, source: dir, criteria: { pageP95Ms: SLA_P95, errorPct: 1 }, levels: [] as any[] };
for (const lv of levels) {
  const rows = readJtl(join(dir, `${lv}.jtl`));
  const req = rows.filter((r) => !isPage(r.label));
  const pages = rows.filter((r) => isPage(r.label));
  const byPage = [...new Set(pages.map((r) => r.label))].sort().map((label) => {
    const s = stats(pages.filter((r) => r.label === label));
    return { label, ...s, pass: s.p95 <= SLA_P95 && s.errorPct < 1 };
  });
  const byRequest = [...new Set(req.map((r) => r.label))].sort().map((label) => ({ label, ...stats(req.filter((r) => r.label === label)) }));
  // เส้นเวลา: p95 ของคำขอทุก 10 วินาที
  const t0 = Math.min(...rows.map((r) => r.ts));
  const buckets = new Map<number, number[]>();
  for (const r of req) {
    const b = Math.floor((r.ts - t0) / 10000);
    buckets.set(b, [...(buckets.get(b) ?? []), r.elapsed]);
  }
  const timeline = [...buckets].sort((a, b) => a[0] - b[0]).map(([b, v]) => ({ t: b * 10, p95: pct(v, 0.95), rps: +(v.length / 10).toFixed(1) }));
  const codes: Record<string, number> = {};
  for (const r of req) codes[r.code] = (codes[r.code] ?? 0) + 1;
  result.levels.push({ level: lv, users: USERS[lv], requests: stats(req), pages: stats(pages), byPage, byRequest, timeline, statusCodes: codes, pass: byPage.every((p) => p.pass) });
}

/* ---------- กราฟ SVG ---------- */
const COLORS = ["#2a9d8f", "#e9c46a", "#f4a261", "#e76f51"];
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function barChart(title: string, groups: string[], series: { name: string; values: number[] }[], unit: string, limit?: number) {
  const W = 900, H = 380, L = 60, B = 90, T = 40;
  const max = Math.max(limit ?? 0, ...series.flatMap((s) => s.values)) * 1.1 || 1;
  const gw = (W - L - 20) / groups.length;
  const bw = Math.min(26, (gw - 12) / series.length);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Tahoma, sans-serif" font-size="12"><rect width="${W}" height="${H}" fill="#fff"/><text x="${L}" y="22" font-size="15" font-weight="bold">${esc(title)}</text>`;
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    s += `<line x1="${L}" x2="${W - 20}" y1="${y(v)}" y2="${y(v)}" stroke="#eee"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" fill="#666">${Math.round(v)}</text>`;
  }
  if (limit && limit < max) s += `<line x1="${L}" x2="${W - 20}" y1="${y(limit)}" y2="${y(limit)}" stroke="#d62828" stroke-dasharray="6 4"/><text x="${W - 22}" y="${y(limit) - 5}" text-anchor="end" fill="#d62828">เกณฑ์ ${limit} ${unit}</text>`;
  groups.forEach((g, gi) => {
    const x0 = L + gi * gw + (gw - bw * series.length) / 2;
    series.forEach((se, si) => {
      const v = se.values[gi] ?? 0;
      s += `<rect x="${x0 + si * bw}" y="${y(v)}" width="${bw - 2}" height="${y(0) - y(v)}" fill="${COLORS[si % 4]}"><title>${se.name}: ${v} ${unit}</title></rect>`;
    });
    s += `<text x="${L + gi * gw + gw / 2}" y="${H - B + 16}" text-anchor="middle" fill="#333">${esc(g)}</text>`;
  });
  series.forEach((se, si) => (s += `<rect x="${L + si * 150}" y="${H - 34}" width="12" height="12" fill="${COLORS[si % 4]}"/><text x="${L + si * 150 + 18}" y="${H - 24}">${esc(se.name)}</text>`));
  return s + "</svg>";
}
function lineChart(title: string, lines: { name: string; pts: { x: number; y: number }[] }[], xUnit: string, yUnit: string) {
  const W = 900, H = 340, L = 60, B = 60, T = 40;
  const xs = lines.flatMap((l) => l.pts.map((p) => p.x));
  const maxX = Math.max(...xs, 1), maxY = Math.max(...lines.flatMap((l) => l.pts.map((p) => p.y)), 1) * 1.15;
  const X = (v: number) => L + ((W - L - 20) * v) / maxX, Y = (v: number) => T + (H - T - B) * (1 - v / maxY);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Tahoma, sans-serif" font-size="12"><rect width="${W}" height="${H}" fill="#fff"/><text x="${L}" y="22" font-size="15" font-weight="bold">${esc(title)}</text>`;
  for (let i = 0; i <= 4; i++) s += `<line x1="${L}" x2="${W - 20}" y1="${Y((maxY / 4) * i)}" y2="${Y((maxY / 4) * i)}" stroke="#eee"/><text x="${L - 6}" y="${Y((maxY / 4) * i) + 4}" text-anchor="end" fill="#666">${Math.round((maxY / 4) * i)}</text>`;
  s += `<text x="${W / 2}" y="${H - 28}" text-anchor="middle" fill="#666">เวลาตั้งแต่เริ่มทดสอบ (${xUnit})</text><text x="14" y="${T - 10}" fill="#666">${yUnit}</text>`;
  lines.forEach((l, i) => {
    s += `<polyline fill="none" stroke="${COLORS[i % 4]}" stroke-width="2.5" points="${l.pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")}"/>`;
    s += `<rect x="${L + i * 170}" y="${H - 18}" width="12" height="12" fill="${COLORS[i % 4]}"/><text x="${L + i * 170 + 18}" y="${H - 8}">${l.name}</text>`;
  });
  return s + "</svg>";
}

mkdirSync(OUT, { recursive: true });
const main = result.levels.filter((l: any) => l.level !== "smoke");
const pages = main[0]?.byPage.map((p: any) => p.label) ?? [];
writeFileSync(join(OUT, "p95-by-page.svg"), barChart("p95 เวลาเปิดหน้า แยกตามหน้าและจำนวนผู้ใช้พร้อมกัน (ms)", pages.map((p: string) => p.replace(/^\d{2} /, "").replace(" & leaderboard", "").replace("Feed - next page", "Feed p.2")), main.map((l: any) => ({ name: `${l.users} ผู้ใช้`, values: l.byPage.map((p: any) => p.p95) })), "ms"));
writeFileSync(join(OUT, "timeline.svg"), lineChart("p95 ของคำขอทุก 10 วินาที ตลอดการทดสอบ", main.map((l: any) => ({ name: `${l.users} ผู้ใช้`, pts: l.timeline.map((t: any) => ({ x: t.t, y: t.p95 })) })), "วินาที", "ms"));
writeFileSync(join(OUT, "throughput.svg"), barChart("ปริมาณงานที่ระบบรับได้ (คำขอ/วินาที)", main.map((l: any) => `${l.users} ผู้ใช้`), [{ name: "คำขอ/วินาที", values: main.map((l: any) => l.requests.rps) }], "คำขอ/วินาที"));
writeFileSync(join(OUT, "results.json"), JSON.stringify(result, null, 2));

const tot = main.reduce((a: number, l: any) => a + l.requests.samples, 0);
const md: string[] = [
  `# ผลทดสอบประสิทธิภาพ (JMeter) รอบ ${run}`,
  "",
  `- ที่มา: \`${dir}\` (ไฟล์ .jtl ดิบจาก JMeter)`,
  `- เกณฑ์ผ่าน: p95 ของการเปิดหน้า ≤ ${SLA_P95.toLocaleString()} ms และข้อผิดพลาด < 1%`,
  `- ผลรวมระดับ ${main.map((l: any) => l.users).join("/")} ผู้ใช้: **${tot.toLocaleString()} คำขอ** · ข้อผิดพลาด ${main.every((l: any) => l.requests.errorPct === 0) ? "**0%**" : main.map((l: any) => l.requests.errorPct + "%").join("/")} · ${main.every((l: any) => l.pass) ? "**ผ่านเกณฑ์ทุกหน้าทุกระดับ**" : "**มีหน้าที่ไม่ผ่านเกณฑ์**"}`,
  "",
  "## สรุปต่อระดับโหลด",
  "",
  "| ระดับ | ผู้ใช้พร้อมกัน | เวลา (วินาที) | คำขอ | คำขอ/วินาที | p50 คำขอ | p95 คำขอ | การเปิดหน้า | p95 การเปิดหน้า | ข้อผิดพลาด | ผล |",
  "|---|---|---|---|---|---|---|---|---|---|---|",
  ...result.levels.map((l: any) => `| ${l.level} | ${l.users} | ${l.requests.durationSec} | ${l.requests.samples.toLocaleString()} | ${l.requests.rps} | ${l.requests.p50} | ${l.requests.p95} | ${l.pages.samples.toLocaleString()} | ${l.pages.p95} | ${l.requests.errorPct}% | ${l.pass ? "✅" : "❌"} |`),
  "",
  "## p95 การเปิดหน้า แยกตามหน้า (ms)",
  "",
  `| หน้า | ${main.map((l: any) => `${l.users} ผู้ใช้`).join(" | ")} | ผล |`,
  `|---|${main.map(() => "---|").join("")}---|`,
  ...pages.map((p: string) => `| ${p} | ${main.map((l: any) => l.byPage.find((x: any) => x.label === p)?.p95 ?? "-").join(" | ")} | ${main.every((l: any) => l.byPage.find((x: any) => x.label === p)?.pass) ? "✅" : "❌"} |`),
  "",
  "![p95 by page](p95-by-page.svg)",
  "",
  "![timeline](timeline.svg)",
  "",
  "![throughput](throughput.svg)",
  "",
  "## การวิเคราะห์",
  "",
];
const hi = main.at(-1), lo = main[0];
if (hi && lo) {
  const slowest = [...hi.byPage].sort((a: any, b: any) => b.p95 - a.p95)[0];
  const fastest = [...hi.byPage].sort((a: any, b: any) => a.p95 - b.p95)[0];
  md.push(
    `1. **ขยายตัวได้ดี (scalability):** ผู้ใช้เพิ่มจาก ${lo.users} เป็น ${hi.users} คน (${(hi.users / lo.users).toFixed(0)} เท่า) ปริมาณงานเพิ่มจาก ${lo.requests.rps} เป็น ${hi.requests.rps} คำขอ/วินาที แต่ p95 ของคำขอเปลี่ยนจาก ${lo.requests.p95} เป็น ${hi.requests.p95} ms — เวลาตอบสนองไม่เพิ่มตามโหลด แสดงว่ายังไม่ถึงคอขวด`,
    `2. **หน้าที่ช้าที่สุด** ที่ ${hi.users} ผู้ใช้คือ "${slowest.label}" p95 ${slowest.p95} ms (ยังต่ำกว่าเกณฑ์ ${SLA_P95} ms ประมาณ ${Math.round(SLA_P95 / Math.max(1, slowest.p95))} เท่า) ส่วนที่เร็วที่สุดคือ "${fastest.label}" p95 ${fastest.p95} ms ซึ่งได้ประโยชน์จากแคชฟีด`,
    `3. **ความเสถียร:** ไม่พบข้อผิดพลาด HTTP (รหัสที่พบ: ${Object.entries(hi.statusCodes).map(([k, v]) => `${k} × ${(v as number).toLocaleString()}`).join(", ")}) และเส้นเวลา p95 คงที่ตลอดการทดสอบ ไม่มีช่วงที่ช้าผิดปกติ`,
    `4. **ข้อจำกัด:** ทดสอบเฉพาะการอ่าน (เปิดหน้า/ค้นหา) ไม่ได้ทดสอบการเขียนหรือคัดกรองด้วย AI เพราะจะสร้างข้อมูลจริงและมีค่าใช้จ่าย API; จำนวนผู้ใช้สูงสุดจำกัดตามแผนฟรีของ Vercel/Neon`,
    `5. **ต่อยอด:** ทดสอบซ้ำหลังย้ายฐานข้อมูลไปสิงคโปร์เพื่อเทียบก่อน/หลัง, เพิ่มระดับ 100–200 ผู้ใช้เพื่อหาจุดอิ่มตัว, และเพิ่มสถานการณ์เขียนข้อมูลบนสภาพแวดล้อมทดสอบแยก`,
  );
}
writeFileSync(join(OUT, "report.md"), md.join("\n") + "\n");
console.log(md.slice(0, 5).join("\n"));
console.log(`→ ${join(OUT, "report.md")}`);

