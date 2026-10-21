#!/usr/bin/env bash
# ThaiPrompt Performance Test (macOS / Linux)
#   ./perf/jmeter/run-all.sh                         # ทดสอบ https://thaiprompt.vercel.app
#   TARGET=http://localhost:3000 ./perf/jmeter/run-all.sh
#   SESSION=<ค่า cookie __Secure-next-auth.session-token> MEMBERS=5 ./perf/jmeter/run-all.sh
#   SCENARIOS="smoke low" ./perf/jmeter/run-all.sh   # เลือกเฉพาะบางระดับ
set -euo pipefail
JMETER=${JMETER:-jmeter}
DIR="$(cd "$(dirname "$0")" && pwd)"
PLAN="$DIR/thaiprompt.jmx"
OUT=${OUT:-"$DIR/results/$(date +%Y%m%d-%H%M%S)"}
TARGET=${TARGET:-https://thaiprompt.vercel.app}
THINK=${THINK:-1000}; SLA=${SLA:-3000}; PAUSE=${PAUSE:-30}
MEMBERS=${MEMBERS:-0}; SESSION=${SESSION:-}
SCENARIOS=${SCENARIOS:-"smoke low medium high"}

proto=${TARGET%%://*}; hostport=${TARGET#*://}; hostport=${hostport%%/*}
host=${hostport%%:*}; port=${hostport#*:}; [ "$port" = "$hostport" ] && port=$([ "$proto" = https ] && echo 443 || echo 80)
cookie=$([ "$proto" = https ] && echo "__Secure-next-auth.session-token" || echo "next-auth.session-token")
[ -n "$SESSION" ] || MEMBERS=0

declare -A T=( [smoke]=2 [low]=10 [medium]=30 [high]=60 [stress]=120 )
declare -A R=( [smoke]=1 [low]=10 [medium]=20 [high]=30 [stress]=60 )
declare -A D=( [smoke]=30 [low]=60 [medium]=120 [high]=180 [stress]=240 )

mkdir -p "$OUT"
echo "Target: $TARGET  →  $OUT"
# warm-up: ปลุก serverless function + ฐานข้อมูล (Neon หลับเมื่อว่าง ~5 นาที) ก่อนเริ่มวัด
for i in 1 2 3 4 5; do curl -s -o /dev/null -w "warm-up /api/health %{http_code} %{time_total}s\n" "$TARGET/api/health" || true; done

for s in $SCENARIOS; do
  echo; echo "=== $s: ${T[$s]} visitors + $MEMBERS members, ramp ${R[$s]}s, ${D[$s]}s ==="
  rm -rf "$OUT/$s-report" "$OUT/$s.jtl"
  "$JMETER" -n -t "$PLAN" -Jprotocol="$proto" -Jhost="$host" -Jport="$port" \
    -Jthreads="${T[$s]}" -Jmembers="$MEMBERS" -Jsession="$SESSION" -JcookieName="$cookie" \
    -Jrampup="${R[$s]}" -Jduration="${D[$s]}" -Jthink="$THINK" -Jsla="$SLA" \
    -l "$OUT/$s.jtl" -e -o "$OUT/$s-report" -j "$OUT/$s-jmeter.log" | grep -E "summary =" || true
  [ "$s" = "${SCENARIOS##* }" ] || sleep "$PAUSE"
done

python3 "$DIR/summarize.py" "$OUT" $SCENARIOS
