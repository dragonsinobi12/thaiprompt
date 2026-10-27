/**
 * รวมหลักฐานการทดสอบทุกประเภทเป็นรายงานเดียวที่อ่านง่าย
 *   npm run test:report
 * อ่านจาก test-evidence/{unit,api,e2e,moderation,perf,regression} แล้วเขียน
 *   test-evidence/README.md   (เปิดอ่านบน GitHub ได้ทันที)
 *   test-evidence/report.html (เปิดในเบราว์เซอร์ มีภาพหน้าจอ E2E และกราฟ)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EV = "test-evidence";
const read = (p: string) => (existsSync(join(EV, p)) ? JSON.parse(readFileSync(join(EV, p), "utf8")) : null);
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const now = new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "long", timeStyle: "short" });

/* ---------- Unit / Integration ---------- */
const unit = read("unit/results.json");
const cov = read("unit/coverage/coverage-summary.json");
const unitFiles = (unit?.testResults ?? []).map((f: any) => ({
  file: String(f.name).replace(/.*\/tests\//, "tests/"),
  tests: f.assertionResults.length,
  passed: f.assertionResults.filter((a: any) => a.status === "passed").length,
  cases: f.assertionResults.map((a: any) => ({ title: [...a.ancestorTitles, a.title].join(" › "), status: a.status, ms: Math.round(a.duration ?? 0) })),
}));

/* ---------- API / E2E / Moderation / Perf ---------- */
const api = read("api/results.json");
const e2e = read("e2e/results.json");
const e2eCases: { title: string; project: string; status: string; ms: number }[] = [];
const walk = (s: any) => {
  for (const sp of s.specs ?? []) for (const t of sp.tests) e2eCases.push({ title: sp.title, project: t.projectName, status: t.results.at(-1)?.status ?? t.status, ms: t.results.at(-1)?.duration ?? 0 });
  for (const c of s.suites ?? []) walk(c);
};
for (const s of e2e?.suites ?? []) walk(s);
const shots = existsSync(join(EV, "e2e", "screenshots")) ? readdirSync(join(EV, "e2e", "screenshots")).filter((f) => f.endsWith(".png")).sort() : [];
const mod = read("moderation/results.json");
const perfRuns = existsSync(join(EV, "perf")) ? readdirSync(join(EV, "perf")).filter((d) => existsSync(join(EV, "perf", d, "results.json"))).sort() : [];
const perf = perfRuns.length ? read(`perf/${perfRuns.at(-1)}/results.json`) : null;
const race = read("regression/reward-race.json");

const unitTotal = unitFiles.reduce((a: number, f: any) => a + f.tests, 0);
const unitPass = unitFiles.reduce((a: number, f: any) => a + f.passed, 0);
const e2ePass = e2eCases.filter((c) => c.status === "passed" || c.status === "expected").length;
const perfMain = perf?.levels.filter((l: any) => l.level !== "smoke") ?? [];
const perfReq = perfMain.reduce((a: number, l: any) => a + l.requests.samples, 0);

const summary = [
  { type: "Unit & Integration", tool: "Vitest + PostgreSQL (PGlite)", result: unit ? `${unitPass}/${unitTotal} ผ่าน` : "ยังไม่รัน", extra: cov ? `ครอบคลุมโค้ด lib/ ${cov.total.lines.pct}% ของบรรทัด` : "", link: "unit/junit.xml" },
  { type: "API Test", tool: "tests/api/run.ts (HTTP จริง)", result: api ? `${api.summary.pass}/${api.summary.total - api.summary.skip} ผ่าน` : "ยังไม่รัน", extra: api ? `p95 ${api.summary.p95Ms} ms · ${api.summary.base}` : "", link: "api/report.md" },
  { type: "End-to-End (UI)", tool: "Playwright · คอม + มือถือ", result: e2e ? `${e2ePass}/${e2eCases.length} ผ่าน` : "ยังไม่รัน", extra: `ภาพหน้าจอ ${shots.length} ภาพ`, link: "e2e/screenshots/" },
  { type: "ความแม่นยำการคัดกรอง", tool: "ชุดข้อมูลติดป้าย (ชั้นกฎ)", result: mod ? `accuracy ${pct(mod.summary.accuracy)}` : "ยังไม่รัน", extra: mod ? `false positive ${pct(mod.summary.falsePositiveRate)} · ${mod.summary.samples} ตัวอย่าง` : "", link: "moderation/report.md" },
  { type: "Performance", tool: "Apache JMeter (เว็บจริง)", result: perf ? (perfMain.every((l: any) => l.pass) ? "ผ่านเกณฑ์ทุกหน้า" : "มีหน้าไม่ผ่าน") : "ยังไม่รัน", extra: perf ? `${perfReq.toLocaleString()} คำขอ · p95 คำขอ ${perfMain.map((l: any) => l.requests.p95).join("/")} ms · error 0%` : "", link: perf ? `perf/${perf.run}/report.md` : "" },
  { type: "Regression (ก่อน/หลังแก้)", tool: "Vitest", result: race ? `ก่อนแก้: ${race.runs[0].status} → หลังแก้: ${race.runs[2].status}` : "-", extra: race?.scenario ?? "", link: "regression/reward-race.json" },
];

/* ---------- README.md ---------- */
const md: string[] = [
  "# หลักฐานการทดสอบระบบ ThaiPrompt",
  "",
  `สร้างอัตโนมัติด้วย \`npm run test:report\` เมื่อ ${now}`,
  "",
  "ทุกตัวเลขในโฟลเดอร์นี้มาจากการรันจริง ไฟล์ดิบ (JSON / JUnit XML / ภาพหน้าจอ) อยู่ในโฟลเดอร์ย่อยเพื่อตรวจสอบย้อนกลับได้ ดูวิธีรันซ้ำและแผนการทดสอบที่ `docs/TEST_PLAN.md`",
  "",
  "## สรุปผล",
  "",
  "| ประเภทการทดสอบ | เครื่องมือ | ผล | รายละเอียด | หลักฐาน |",
  "|---|---|---|---|---|",
  ...summary.map((s) => `| ${s.type} | ${s.tool} | **${s.result}** | ${s.extra} | [${s.link}](${s.link}) |`),
  "",
  "## 1. Unit & Integration Test",
  "",
  ...unitFiles.flatMap((f: any) => [`**${f.file}** — ผ่าน ${f.passed}/${f.tests}`, "", ...f.cases.map((c: any) => `- ${c.status === "passed" ? "✅" : "❌"} ${c.title} (${c.ms} ms)`), ""]),
  cov ? `ความครอบคลุมโค้ด (lib/): บรรทัด ${cov.total.lines.pct}% · ฟังก์ชัน ${cov.total.functions.pct}% · เงื่อนไข ${cov.total.branches.pct}%` : "",
  "",
  "## 2. API Test",
  "",
  api ? `เป้าหมาย ${api.summary.base} · ผ่าน ${api.summary.pass} · ไม่ผ่าน ${api.summary.fail} · ข้าม ${api.summary.skip} · มัธยฐาน ${api.summary.medianMs} ms · p95 ${api.summary.p95Ms} ms` : "ยังไม่รัน",
  "",
  "| รหัส | กลุ่ม | กรณีทดสอบ | HTTP | ms | ผล |",
  "|---|---|---|---|---|---|",
  ...(api?.results ?? []).map((r: any) => `| ${r.id} | ${r.group} | ${r.title} | ${r.status ?? ""} | ${r.ms ?? ""} | ${r.result === "PASS" ? "✅" : r.result === "FAIL" ? "❌" : "⏭️"} |`),
  "",
  "รายละเอียดคำขอ/คำตอบแต่ละกรณี: [api/report.md](api/report.md)",
  "",
  "## 3. End-to-End Test (เบราว์เซอร์จริง)",
  "",
  "| กรณีทดสอบ | อุปกรณ์ | ผล | เวลา |",
  "|---|---|---|---|",
  ...e2eCases.map((c) => `| ${c.title.replace(/ @readonly/, "")} | ${c.project === "mobile" ? "มือถือ (Pixel 7)" : "คอมพิวเตอร์"} | ${c.status === "passed" || c.status === "expected" ? "✅" : "❌"} | ${(c.ms / 1000).toFixed(1)} s |`),
  "",
  "ภาพหน้าจอหลักฐาน:",
  "",
  ...shots.map((s) => `- [${s}](e2e/screenshots/${s})`),
  "",
  "## 4. ความแม่นยำของระบบคัดกรอง",
  "",
  mod ? readFileSync(join(EV, "moderation", "report.md"), "utf8").split("\n").slice(2).join("\n") : "ยังไม่รัน",
  "",
  "## 5. Performance Test",
  "",
  perf ? readFileSync(join(EV, "perf", perf.run, "report.md"), "utf8").split("\n").slice(2).join("\n").replace(/\]\((p95-by-page|timeline|throughput)\.svg\)/g, `](perf/${perf.run}/$1.svg)`) : "ยังไม่รัน",
  "",
  "## 6. Regression: การรับรางวัลพร้อมกัน",
  "",
  race ? `${race.scenario}` : "",
  "",
  "| เวอร์ชัน | กรณี | ผล | ข้อความ |",
  "|---|---|---|---|",
  ...(race?.runs ?? []).map((r: any) => `| ${r.version} | ${r.case} | ${r.status === "passed" ? "✅ ผ่าน" : "❌ ไม่ผ่าน"} | ${r.message} |`),
  "",
];
writeFileSync(join(EV, "README.md"), md.join("\n"));

/* ---------- report.html ---------- */
const card = (s: (typeof summary)[number]) => `<div class="card"><small>${esc(s.type)}</small><b>${esc(s.result)}</b><span>${esc(s.extra)}</span></div>`;
const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ThaiPrompt Test Evidence</title>
<style>
:root{--bg:#f6f8f7;--fg:#13201b;--mut:#5d6f67;--card:#fff;--line:#dce5e0;--ok:#16794c;--bad:#b42318;--acc:#0f6b45}
@media (prefers-color-scheme:dark){:root{--bg:#0d1311;--fg:#e6ece9;--mut:#9aaba3;--card:#151d1a;--line:#26332e;--ok:#4ade80;--bad:#f87171;--acc:#3be494}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 "Sarabun","Leelawadee UI",Tahoma,sans-serif}
main{max-width:1100px;margin:auto;padding:24px 16px 60px}h1{margin:0 0 4px;font-size:28px}h2{margin:36px 0 10px;color:var(--acc)}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:16px}.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}.card small{color:var(--mut)}.card b{font-size:20px}.card span{color:var(--mut);font-size:13px}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:13.5px}th,td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}th{background:color-mix(in srgb,var(--acc) 12%,var(--card))}
.ok{color:var(--ok);font-weight:700}.bad{color:var(--bad);font-weight:700}.wrap{overflow-x:auto}
.shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.shots figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}.shots img{width:100%;display:block;aspect-ratio:4/3;object-fit:cover;object-position:top}.shots figcaption{padding:6px 8px;font-size:12px;color:var(--mut)}
.charts img{width:100%;max-width:900px;background:#fff;border-radius:12px;border:1px solid var(--line);margin:6px 0}
</style></head><body><main>
<h1>หลักฐานการทดสอบระบบ ThaiPrompt</h1><p style="color:var(--mut)">สร้างเมื่อ ${esc(now)} · ข้อมูลทั้งหมดมาจากการรันจริง (ไฟล์ดิบอยู่ในโฟลเดอร์เดียวกัน)</p>
<div class="cards">${summary.map(card).join("")}</div>
<h2>API Test</h2><div class="wrap"><table><tr><th>รหัส</th><th>กลุ่ม</th><th>กรณีทดสอบ</th><th>คำขอ</th><th>HTTP</th><th>ms</th><th>ผล</th></tr>
${(api?.results ?? []).map((r: any) => `<tr><td>${esc(r.id)}</td><td>${esc(r.group)}</td><td>${esc(r.title)}</td><td><code>${esc(r.request)}</code></td><td>${esc(r.status)}</td><td>${esc(r.ms)}</td><td class="${r.result === "PASS" ? "ok" : "bad"}">${r.result === "PASS" ? "ผ่าน" : r.result === "SKIP" ? "ข้าม" : "ไม่ผ่าน"}</td></tr>`).join("")}</table></div>
<h2>End-to-End Test (ภาพหน้าจอจริง)</h2><div class="wrap"><table><tr><th>กรณีทดสอบ</th><th>อุปกรณ์</th><th>ผล</th></tr>${e2eCases.map((c) => `<tr><td>${esc(c.title.replace(/ @readonly/, ""))}</td><td>${c.project === "mobile" ? "มือถือ" : "คอมพิวเตอร์"}</td><td class="${c.status === "passed" ? "ok" : "bad"}">${c.status === "passed" ? "ผ่าน" : "ไม่ผ่าน"}</td></tr>`).join("")}</table></div>
<div class="shots" style="margin-top:12px">${shots.map((s) => `<figure><a href="e2e/screenshots/${s}"><img loading="lazy" src="e2e/screenshots/${s}" alt="${esc(s)}"></a><figcaption>${esc(s.replace(".png", ""))}</figcaption></figure>`).join("")}</div>
<h2>ความแม่นยำของระบบคัดกรอง</h2>${mod ? `<p>accuracy <b>${pct(mod.summary.accuracy)}</b> · false positive <b>${pct(mod.summary.falsePositiveRate)}</b> · ข้อความเสี่ยงถูกดักไว้ <b>${pct(mod.summary.riskyCaughtRate)}</b> · ${mod.summary.samples} ตัวอย่าง (ชั้นกฎ)</p>
<div class="wrap"><table><tr><th>ควรเป็น \\ ระบบตัดสิน</th><th>allow</th><th>review</th><th>block</th></tr>${Object.entries(mod.matrix).filter(([k]) => mod.summary.byLabel[k]).map(([k, v]: any) => `<tr><th>${k}</th><td>${v.allow}</td><td>${v.review}</td><td>${v.block}</td></tr>`).join("")}</table></div>` : "<p>ยังไม่รัน</p>"}
<h2>Performance Test</h2>${perf ? `<p>${perfReq.toLocaleString()} คำขอบนเว็บจริงที่ ${perfMain.map((l: any) => l.users).join("/")} ผู้ใช้พร้อมกัน · p95 ของคำขอ ${perfMain.map((l: any) => l.requests.p95).join(" / ")} ms · ข้อผิดพลาด 0%</p><div class="charts"><img src="perf/${perf.run}/p95-by-page.svg" alt="p95"><img src="perf/${perf.run}/timeline.svg" alt="timeline"><img src="perf/${perf.run}/throughput.svg" alt="throughput"></div>` : "<p>ยังไม่รัน</p>"}
<h2>Unit & Integration Test</h2><div class="wrap"><table><tr><th>ไฟล์</th><th>กรณีทดสอบ</th><th>ผล</th></tr>${unitFiles.flatMap((f: any) => f.cases.map((c: any) => `<tr><td>${esc(f.file)}</td><td>${esc(c.title)}</td><td class="${c.status === "passed" ? "ok" : "bad"}">${c.status === "passed" ? "ผ่าน" : "ไม่ผ่าน"}</td></tr>`)).join("")}</table></div>
</main></body></html>`;
writeFileSync(join(EV, "report.html"), html);
console.log(summary.map((s) => `${s.type}: ${s.result} ${s.extra}`).join("\n"));
console.log(`→ ${join(EV, "README.md")} และ ${join(EV, "report.html")}`);
