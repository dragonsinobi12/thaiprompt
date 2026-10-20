/**
 * Performance test (load test) ด้วย autocannon
 *   npm run perf                          → ทดสอบ http://localhost:3000 (รัน npm run build && npm start ก่อน)
 *   PERF_URL=https://xxx.vercel.app npm run perf
 *   PERF_DURATION=20 PERF_CONNECTIONS=50 npm run perf
 * ผลลัพธ์: จำนวนคำขอต่อวินาที และ latency p50 / p97.5 / p99 ของแต่ละ endpoint + บันทึกเป็น perf-results.json
 */
import autocannon from "autocannon";
import { writeFileSync } from "node:fs";

const BASE = (process.env.PERF_URL || "http://localhost:3000").replace(/\/$/, "");
const duration = Number(process.env.PERF_DURATION || 10);
const connections = Number(process.env.PERF_CONNECTIONS || 20);

const targets: { name: string; path: string; method?: "GET" | "POST"; headers?: Record<string, string>; budgetP97?: number }[] = [
  { name: "health (DB ping)", path: "/api/health", budgetP97: 500 },
  { name: "feed: popular", path: "/api/posts?tab=all&sort=popular&limit=12", budgetP97: 800 },
  { name: "feed: trending", path: "/api/posts?tab=all&sort=trending&limit=12", budgetP97: 1000 },
  { name: "feed: search", path: "/api/posts?tab=all&q=%E0%B8%AA%E0%B8%A3%E0%B8%B8%E0%B8%9B&sort=rating", budgetP97: 1000 },
  { name: "feed: profession", path: "/api/posts?tab=all&profession=teacher", budgetP97: 800 },
  { name: "post detail page", path: "/post/p1", budgetP97: 1200 },
  { name: "trending page (cached)", path: "/trending", budgetP97: 800 },
  { name: "home page (static)", path: "/", budgetP97: 300 },
  { name: "leaderboard", path: "/api/leaderboard?period=week", budgetP97: 800 },
];

function run(t: (typeof targets)[number]) {
  return new Promise<autocannon.Result>((resolve, reject) => {
    const inst = autocannon({ url: BASE + t.path, method: t.method ?? "GET", headers: t.headers, duration, connections }, (err, res) => (err ? reject(err) : resolve(res)));
    autocannon.track(inst, { renderProgressBar: false, renderResultsTable: false, renderLatencyTable: false });
  });
}

async function main() {
  console.log(`Load test ${BASE} — ${connections} connections × ${duration}s ต่อ endpoint\n`);
  const rows: Record<string, unknown>[] = [];
  for (const t of targets) {
    const r = await run(t);
    const p97 = r.latency.p97_5;
    const row = {
      endpoint: t.name,
      "req/s (avg)": Math.round(r.requests.average),
      "p50 ms": r.latency.p50,
      "p97.5 ms": p97,
      "p99 ms": r.latency.p99,
      "non-2xx": r.non2xx,
      errors: r.errors + r.timeouts,
      budget: t.budgetP97 ? (p97 <= t.budgetP97 ? `✓ ≤${t.budgetP97}` : `✗ >${t.budgetP97}`) : "-",
    };
    rows.push(row);
    console.log(`${row.budget.startsWith("✗") ? "✗" : "✓"} ${t.name}: ${row["req/s (avg)"]} req/s, p97.5 ${p97} ms`);
  }
  console.log();
  console.table(rows);
  writeFileSync("perf-results.json", JSON.stringify({ base: BASE, duration, connections, at: new Date().toISOString(), rows }, null, 2));
  console.log("บันทึกผลที่ perf-results.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
