/**
 * ประเมินตัวตรวจองค์ประกอบ Prompt ในโหมดฝึกซ้อม เทียบเวอร์ชันก่อนและหลังแก้
 *   npm run test:practice
 * ผลลัพธ์: test-evidence/practice/results.json และ report.md
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PRACTICE_TASKS } from "../../lib/data";
import { evaluateRubric } from "../../lib/practice";
import { PRACTICE_SAMPLES, VALIDATION_SAMPLES, type PracticeSample } from "./dataset";

const KEYS = ["role", "context", "format", "constraint"] as const;
const TH = { role: "บทบาท", context: "บริบท", format: "รูปแบบผลลัพธ์", constraint: "ข้อจำกัด" } as const;
const OUT = join("test-evidence", "practice");
/** คำสำคัญของเวอร์ชันแรก (ค้นแบบข้อความย่อยตรง ๆ) เก็บไว้เป็นค่าเปรียบเทียบ */
const LEGACY = JSON.parse(readFileSync(join("tests", "practice-eval", "legacy-keywords.json"), "utf8")) as Record<string, Record<string, string[]>>;

type Judge = (task: string, text: string) => boolean[];
const before: Judge = (task, text) => KEYS.map((k) => LEGACY[task][k].some((w) => text.toLowerCase().includes(w.toLowerCase())));
const after: Judge = (task, text) => {
  const r = evaluateRubric(text, PRACTICE_TASKS.find((t) => t.id === task)!.rubric);
  return KEYS.map((k) => r.find((x) => x.key === k)!.pass);
};

function score(judge: Judge, samples: PracticeSample[]) {
  const per = Object.fromEntries(KEYS.map((k) => [k, { tp: 0, fp: 0, fn: 0, tn: 0 }])) as Record<(typeof KEYS)[number], { tp: number; fp: number; fn: number; tn: number }>;
  const rows = samples.map((s) => {
    const got = judge(s.task, s.text);
    KEYS.forEach((k, i) => per[k][s.expect[i] ? (got[i] ? "tp" : "fn") : got[i] ? "fp" : "tn"]++);
    return { id: s.id, task: s.task, text: s.text, expect: s.expect.map(Boolean), got, exact: got.every((g, i) => g === !!s.expect[i]) };
  });
  const sum = Object.values(per).reduce((a, b) => ({ tp: a.tp + b.tp, fp: a.fp + b.fp, fn: a.fn + b.fn, tn: a.tn + b.tn }));
  const m = (x: typeof sum) => {
    const precision = x.tp + x.fp ? x.tp / (x.tp + x.fp) : 0;
    const recall = x.tp + x.fn ? x.tp / (x.tp + x.fn) : 0;
    return { ...x, accuracy: (x.tp + x.tn) / (x.tp + x.fp + x.fn + x.tn), precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0 };
  };
  return { overall: m(sum), per: Object.fromEntries(KEYS.map((k) => [k, m(per[k])])), exact: rows.filter((r) => r.exact).length, rows };
}

const pct = (x: number) => (x * 100).toFixed(1) + "%";
const mark = (v: boolean[]) => v.map((x) => (x ? "✓" : "–")).join(" ");

function section(title: string, note: string, samples: PracticeSample[]) {
  const a = score(before, samples);
  const b = score(after, samples);
  const n = samples.length;
  const md = [
    `## ${title}`,
    "",
    `${n} ข้อความ × 4 องค์ประกอบ = ${n * 4} การตัดสิน · ${note}`,
    "",
    "| ตัวชี้วัด | ก่อนแก้ (ค้นข้อความย่อย) | หลังแก้ (คำสำคัญ + เงื่อนไขขอบคำ) |",
    "|---|---|---|",
    `| ตัดสินถูกรายองค์ประกอบ | ${pct(a.overall.accuracy)} | ${pct(b.overall.accuracy)} |`,
    `| Precision | ${pct(a.overall.precision)} | ${pct(b.overall.precision)} |`,
    `| Recall | ${pct(a.overall.recall)} | ${pct(b.overall.recall)} |`,
    `| F1 | ${pct(a.overall.f1)} | ${pct(b.overall.f1)} |`,
    `| ให้ผ่านทั้งที่ยังขาด (false positive) | ${a.overall.fp} | ${b.overall.fp} |`,
    `| ไม่ให้ผ่านทั้งที่มีแล้ว (false negative) | ${a.overall.fn} | ${b.overall.fn} |`,
    `| ถูกครบทั้ง 4 องค์ประกอบ | ${a.exact}/${n} | ${b.exact}/${n} |`,
    "",
    "| องค์ประกอบ | ถูกต้องก่อนแก้ | ถูกต้องหลังแก้ | Precision | Recall | F1 |",
    "|---|---|---|---|---|---|",
    ...KEYS.map((k) => `| ${TH[k]} | ${pct(a.per[k].accuracy)} | ${pct(b.per[k].accuracy)} | ${pct(b.per[k].precision)} | ${pct(b.per[k].recall)} | ${pct(b.per[k].f1)} |`),
    "",
    "| รหัส | โจทย์ | ข้อความ | ควรเป็น | ก่อนแก้ | หลังแก้ |",
    "|---|---|---|---|---|---|",
    ...b.rows.map((r, i) => `| ${r.id} | ${r.task} | ${r.text.replace(/\|/g, "/")} | ${mark(r.expect)} | ${mark(a.rows[i].got)} | ${mark(r.got)}${r.exact ? "" : " ✗"} |`),
    "",
  ];
  return { before: a, after: b, md };
}

const dev = section("ชุดพัฒนา", "ใช้ออกแบบกฎ ตัวเลขหลังแก้จึงสูงเกินจริงและห้ามใช้อ้างความแม่นยำ", PRACTICE_SAMPLES);
const val = section("ชุดตรวจสอบ", "เขียนหลังกฎเสร็จ วัดครั้งเดียว ไม่นำผลกลับไปแก้กฎ — ใช้ตัวเลขชุดนี้รายงานผล", VALIDATION_SAMPLES);
const md = [
  "# ผลประเมินตัวตรวจองค์ประกอบ Prompt (โหมดฝึกซ้อม)",
  "",
  "ลำดับเครื่องหมายในตาราง: บทบาท บริบท รูปแบบผลลัพธ์ ข้อจำกัด · ป้ายกำกับโดยคณะผู้จัดทำ ยังไม่ใช่ชุดทดสอบอิสระ",
  "",
  ...val.md,
  ...dev.md,
];
mkdirSync(OUT, { recursive: true });
const strip = ({ before, after }: typeof val) => ({ before, after });
writeFileSync(join(OUT, "results.json"), JSON.stringify({ validation: strip(val), development: strip(dev) }, null, 2));
writeFileSync(join(OUT, "report.md"), md.join("\n"));
console.log(val.md.slice(0, 22).join("\n"));
console.log("ชุดตรวจสอบที่ยังตัดสินไม่ตรง:", val.after.rows.filter((r) => !r.exact).map((r) => `${r.id} ควร ${mark(r.expect)} ได้ ${mark(r.got)}`).join(" | ") || "-");
