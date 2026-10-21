"""สรุปผล JMeter หลายระดับโหลด → summary.csv + summary.md (เทียบกับเกณฑ์ SLA)
ใช้: python summarize.py <โฟลเดอร์ผล> smoke low medium high"""
import csv, json, os, sys

out, levels = sys.argv[1], sys.argv[2:]
SLA_P95 = int(os.environ.get("SLA_P95", 1500))  # เกณฑ์ p95 ต่อ "การเปิดหน้า" 1 ครั้ง (ms)
rows = []
for lv in levels:
    f = os.path.join(out, f"{lv}-report", "statistics.json")
    if not os.path.exists(f):
        continue
    for label, v in json.load(open(f, encoding="utf-8")).items():
        if not (label[:2].isdigit() or label.startswith("M") and label[1:2].isdigit() or label == "Total"):
            continue  # สรุปเฉพาะระดับ "หน้า" (Transaction) + Total
        rows.append({
            "level": lv, "transaction": label, "samples": v["sampleCount"],
            "avg_ms": round(v["meanResTime"]), "median_ms": round(v["medianResTime"]),
            "p90_ms": round(v["pct1ResTime"]), "p95_ms": round(v["pct2ResTime"]), "p99_ms": round(v["pct3ResTime"]),
            "max_ms": v["maxResTime"], "rps": round(v["throughput"], 2), "error_pct": round(v["errorPct"], 2),
            "pass": "-" if label == "Total" else ("PASS" if v["pct2ResTime"] <= SLA_P95 and v["errorPct"] < 1 else "FAIL"),
        })
if not rows:
    sys.exit("ไม่พบผล statistics.json")
with open(os.path.join(out, "summary.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
cols = list(rows[0])
md = ["| " + " | ".join(cols) + " |", "|" + "---|" * len(cols)] + ["| " + " | ".join(str(r[c]) for c in cols) + " |" for r in rows]
open(os.path.join(out, "summary.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")
print("\n".join(md))
fails = [r for r in rows if r["pass"] == "FAIL"]
print(f"\nเกณฑ์: p95 ≤ {SLA_P95} ms ต่อการเปิดหน้า และ error < 1%  →  ไม่ผ่าน {len(fails)} รายการ")
