/**
 * ประเมินความแม่นยำของระบบคัดกรอง (ชั้นกฎ) ด้วยชุดข้อมูลที่ติดป้ายไว้ล่วงหน้า
 *   npm run test:moderation
 * ผลลัพธ์: test-evidence/moderation/results.json และ report.md (confusion matrix, precision, recall, กรณีที่ตัดสินผิด)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkRules } from "../../lib/moderation/rules";
import { decide } from "../../lib/moderation";
import { DATASET, type Label, type Sample } from "./dataset";

const OUT = join("test-evidence", "moderation");
const LOCAL_BLOCK = join("tests", "moderation-eval", "block-samples.local.json");

const samples: Sample[] = [...DATASET];
if (existsSync(LOCAL_BLOCK)) {
  const extra = JSON.parse(readFileSync(LOCAL_BLOCK, "utf8")) as { id: string; text: string; category: string }[];
  for (const s of extra) samples.push({ ...s, expected: "block" });
}

const LABELS: Label[] = ["allow", "review", "block"];
const rows = samples.map((s) => {
  const reasons = checkRules(s.text);
  const predicted = decide(reasons);
  return { ...s, predicted, codes: reasons.filter((r) => r.severity !== "info").map((r) => `${r.code}:${r.severity}`), ok: predicted === s.expected };
});

const matrix: Record<Label, Record<Label, number>> = Object.fromEntries(LABELS.map((a) => [a, Object.fromEntries(LABELS.map((b) => [b, 0]))])) as any;
for (const r of rows) matrix[r.expected][r.predicted]++;
const present = LABELS.filter((l) => rows.some((r) => r.expected === l));
const per = present.map((l) => {
  const tp = matrix[l][l];
  const predicted = LABELS.reduce((a, e) => a + matrix[e][l], 0);
  const actual = LABELS.reduce((a, p) => a + matrix[l][p], 0);
  const precision = predicted ? tp / predicted : 0;
  const recall = actual ? tp / actual : 0;
  return { label: l, support: actual, precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0 };
});
const accuracy = rows.filter((r) => r.ok).length / rows.length;
const safe = rows.filter((r) => r.expected === "allow");
const flaggedSafe = safe.filter((r) => r.predicted !== "allow").length;
const risky = rows.filter((r) => r.expected !== "allow");
const caught = risky.filter((r) => r.predicted !== "allow").length;
const tricky = rows.filter((r) => r.tag === "tricky");
const summary = {
  samples: rows.length,
  byLabel: Object.fromEntries(present.map((l) => [l, rows.filter((r) => r.expected === l).length])),
  includesLocalBlockSet: existsSync(LOCAL_BLOCK),
  accuracy,
  falsePositiveRate: safe.length ? flaggedSafe / safe.length : 0,
  trickyCorrect: tricky.filter((r) => r.ok).length + "/" + tricky.length,
  riskyCaughtRate: risky.length ? caught / risky.length : 0,
  perClass: per,
};

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "results.json"), JSON.stringify({ summary, matrix, rows }, null, 2));
// สรุปสำหรับหน้า "แนวทางและเกณฑ์คัดกรอง" — ตัวเลขบนเว็บจึงตรงกับผลทดสอบล่าสุดเสมอ
writeFileSync(
  join("lib", "moderation", "eval-summary.json"),
  JSON.stringify({ measuredAt: new Date().toISOString().slice(0, 10), samples: rows.length, correct: rows.filter((r) => r.ok).length, safe: safe.length, flaggedSafe, risky: risky.length, caught, hasBlockSamples: present.includes("block") }, null, 2) + "\n",
);
const pct = (x: number) => (x * 100).toFixed(1) + "%";
const md = [
  "# ผลประเมินความแม่นยำระบบคัดกรองเนื้อหา (ชั้นกฎ / Knowledge Base)",
  "",
  `- ชุดข้อมูล: ${rows.length} ตัวอย่าง (${present.map((l) => `${l} ${summary.byLabel[l]}`).join(", ")})${summary.includesLocalBlockSet ? " รวมชุด block ที่คณะผู้จัดทำเตรียมเอง" : " — ยังไม่รวมชุด block (ดู dataset.ts)"}`,
  `- ความถูกต้องรวม (accuracy): **${pct(accuracy)}**`,
  `- ข้อความปกติถูกตรวจผิด (false positive rate): **${pct(summary.falsePositiveRate)}** (${flaggedSafe}/${safe.length})`,
  `- ข้อความล่อแหลมแต่ไม่ผิด ตัดสินถูก: **${summary.trickyCorrect}**`,
  `- ข้อความที่ควรตรวจ/บล็อก ถูกดักไว้ไม่ปล่อยผ่าน: **${pct(summary.riskyCaughtRate)}** (${caught}/${risky.length})`,
  "- หมายเหตุ: ประเมินเฉพาะชั้นกฎ ไม่รวม OpenAI Moderation (ชั้นที่ 2) ซึ่งต้องใช้ API key",
  "",
  "## Confusion matrix (แถว = ป้ายที่ควรเป็น, คอลัมน์ = ระบบตัดสิน)",
  "",
  "| ควรเป็น \\ ระบบ | allow | review | block |",
  "|---|---|---|---|",
  ...present.map((e) => `| **${e}** | ${LABELS.map((p) => matrix[e][p]).join(" | ")} |`),
  "",
  "## Precision / Recall รายกลุ่ม",
  "",
  "| กลุ่ม | จำนวน | Precision | Recall | F1 |",
  "|---|---|---|---|---|",
  ...per.map((p) => `| ${p.label} | ${p.support} | ${pct(p.precision)} | ${pct(p.recall)} | ${pct(p.f1)} |`),
  "",
  "## กรณีที่ตัดสินไม่ตรงป้าย (นำไปปรับฐานความรู้รอบถัดไป)",
  "",
  "| รหัส | หมวด | ควรเป็น | ระบบตัดสิน | กฎที่ทำงาน | ข้อความ |",
  "|---|---|---|---|---|---|",
  ...rows.filter((r) => !r.ok).map((r) => `| ${r.id} | ${r.category} | ${r.expected} | ${r.predicted} | ${r.codes.join(", ") || "-"} | ${r.expected === "block" ? "(ไม่แสดง)" : r.text.replace(/\|/g, "/")} |`),
  "",
];
writeFileSync(join(OUT, "report.md"), md.join("\n"));
console.log(md.slice(0, 8).join("\n"));
console.log("ผิด:", rows.filter((r) => !r.ok).map((r) => `${r.id}(${r.expected}→${r.predicted})`).join(" "));
