/**
 * แปลงคำตอบจริงของ AI (scripts/ai-results/<id>.json) เป็นภาพ 1600×900 สำหรับใช้เป็นรูปปกโพสต์
 * ใช้ Microsoft Edge / Google Chrome แบบ headless ที่มีในเครื่องอยู่แล้ว (ไม่ต้องติดตั้งแพ็กเกจเพิ่ม)
 * ระบุเบราว์เซอร์เองได้ด้วย $env:BROWSER_PATH
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const SRC = join("scripts", "ai-results");
const OUT = join("public", "images", "posts");
const TMP = join("scripts", "ai-results", ".render");

function findBrowser() {
  const c = [
    process.env.BROWSER_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean) as string[];
  const hit = c.find((p) => existsSync(p));
  if (!hit) throw new Error("ไม่พบ Edge/Chrome — ตั้ง $env:BROWSER_PATH เป็นที่อยู่ของ msedge.exe หรือ chrome.exe");
  return hit;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Markdown แบบย่อ: หัวข้อ, ตัวหนา, รายการ, ตาราง, code block */
function md(src: string) {
  const lines = src.replace(/\r/g, "").split("\n");
  const out: string[] = [];
  let i = 0;
  const inline = (s: string) =>
    esc(s)
      .replace(/&lt;br\s*\/?&gt;/gi, "<br>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/(^|\s)\*([^*]+)\*/g, "$1<i>$2</i>");
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre>${esc(buf.join("\n"))}</pre>`);
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(l)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        const cells = lines[i].trim().slice(1, -1).split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      out.push(`<table>${rows.map((r, ri) => `<tr>${r.map((c) => (ri ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`)).join("")}</tr>`).join("")}</table>`);
      continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if (h) out.push(`<h${Math.min(4, h[1].length + 1)}>${inline(h[2])}</h${Math.min(4, h[1].length + 1)}>`);
    else if (/^\s*[-*•]\s+/.test(l)) out.push(`<p class="li">• ${inline(l.replace(/^\s*[-*•]\s+/, ""))}</p>`);
    else if (/^\s*\d+[.)]\s+/.test(l)) out.push(`<p class="li">${inline(l.trim())}</p>`);
    else if (/^\s*(---|\*\*\*)\s*$/.test(l)) out.push("<hr>");
    else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
    i++;
  }
  return out.join("\n");
}

function html(r: { title: string; model: string; prompt: string; answer: string; createdAt: string }, fontDir: string) {
  const f = (w: number, set: string) => `@font-face{font-family:A;font-weight:${w};src:url(${fontDir}/anuphan-${set}-${w}-normal.woff2)}`;
  const fonts = [400, 600, 700].flatMap((w) => [f(w, "thai"), f(w, "latin")]).join("");
  const prompt = r.prompt.length > 520 ? r.prompt.slice(0, 520) + " …" : r.prompt;
  const date = new Date(r.createdAt).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
  return `<!doctype html><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0}
body{width:1600px;height:900px;overflow:hidden;font-family:A,"Leelawadee UI",Tahoma,sans-serif;background:#0b0f0e;color:#e7ece9;padding:44px 56px;display:grid;grid-template-columns:520px 1fr;gap:36px}
.side{display:flex;flex-direction:column;gap:18px}
.tag{display:inline-flex;align-items:center;gap:10px;font-size:22px;font-weight:700;color:#3be494}
.tag span{font-weight:400;color:#9fb0a8;font-size:18px}
h1{font-size:34px;line-height:1.25;font-weight:700}
.bubble{background:#17201d;border:1px solid #26332e;border-radius:22px;padding:20px 22px;font-size:17px;line-height:1.55;white-space:pre-wrap;color:#c9d4cf;max-height:520px;overflow:hidden;position:relative}
.bubble:after{content:"";position:absolute;inset:auto 0 0 0;height:60px;background:linear-gradient(transparent,#17201d)}
.lbl{font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:#7f918a;font-weight:600}
.foot{margin-top:auto;font-size:15px;color:#7f918a}
.ans{background:#121816;border:1px solid #26332e;border-radius:26px;padding:30px 34px;overflow:hidden;position:relative;font-size:19px;line-height:1.62}
.ans:after{content:"";position:absolute;inset:auto 0 0 0;height:90px;background:linear-gradient(transparent,#121816)}
.ans h2,.ans h3,.ans h4{font-size:23px;margin:14px 0 6px;color:#fff}
.ans p{margin:4px 0}.ans .li{padding-left:6px}
.ans b{color:#fff}.ans code{font-family:Consolas,monospace;background:#1d2724;padding:1px 6px;border-radius:6px;font-size:16px}
.ans pre{font-family:Consolas,monospace;font-size:15px;background:#0b0f0e;border:1px solid #26332e;border-radius:12px;padding:12px 14px;margin:8px 0;white-space:pre-wrap}
.ans table{border-collapse:collapse;margin:10px 0;font-size:16px;width:100%}.ans th,.ans td{border:1px solid #2c3a35;padding:6px 10px;text-align:left;vertical-align:top}.ans th{background:#1a2420;color:#fff}
.ans hr{border:0;border-top:1px solid #26332e;margin:10px 0}
</style>
<div class="side">
  <div class="tag">ผลลัพธ์จริง <span>${esc(r.model)}</span></div>
  <h1>${esc(r.title)}</h1>
  <div class="lbl">Prompt ที่ส่ง (ใส่ข้อมูลตัวอย่างแล้ว)</div>
  <div class="bubble">${esc(prompt)}</div>
  <div class="foot">ThaiPrompt · สร้างเมื่อ ${date} · ข้อมูลตัวอย่างเป็นข้อมูลสมมติ</div>
</div>
<div class="ans">${md(r.answer)}</div>`;
}

export async function renderAll(ids: string[] = []) {
  const browser = findBrowser();
  mkdirSync(TMP, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const fontDir = pathToFileURL(resolve("public", "fonts")).href;
  const files = readdirSync(SRC).filter((f) => f.endsWith(".json"));
  let n = 0;
  for (const f of files) {
    const r = JSON.parse(readFileSync(join(SRC, f), "utf8"));
    if (r.kind !== "text" || (ids.length && !ids.includes(r.id))) continue;
    const page = resolve(TMP, `${r.id}.html`);
    writeFileSync(page, html(r, fontDir));
    const out = resolve(OUT, `${r.id}.png`);
    execFileSync(browser, [...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=1600,900`, `--screenshot=${out}`, pathToFileURL(page).href], { stdio: "ignore" });
    console.log(`รูป ${r.id} → ${out}`);
    n++;
  }
  console.log(`เสร็จ ${n} รูป — ตรวจรูปใน public/images/posts แล้ว commit + push (build จะผูกรูปกับโพสต์ให้อัตโนมัติ)`);
}
