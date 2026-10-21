# ThaiPrompt Performance Test (Windows / PowerShell) — ใช้แนวทางเดียวกับ jmeter-workshop
#
# วิธีใช้ (เปิด PowerShell ที่โฟลเดอร์โปรเจกต์):
#   .\perf\jmeter\run-all.ps1                                   # ทดสอบเว็บจริง https://thaiprompt.vercel.app (smoke, low, medium, high)
#   .\perf\jmeter\run-all.ps1 -Scenarios smoke                  # ทดสอบสั้น ๆ 30 วินาที ก่อนรันจริง
#   .\perf\jmeter\run-all.ps1 -Target http://localhost:3000     # ทดสอบในเครื่อง (npm run build && npm start)
#   .\perf\jmeter\run-all.ps1 -Session "<cookie>" -Members 5    # เพิ่มผู้ใช้ที่ล็อกอิน (ดูวิธีเอา cookie ใน docs/PERFORMANCE_TEST.md)
#
# ผลลัพธ์: perf\jmeter\results\<วันเวลา>\  → summary.csv, summary.md, <ระดับ>-report\index.html

param(
    [string]$Target = "https://thaiprompt.vercel.app",
    [string[]]$Scenarios = @("smoke", "low", "medium", "high"),
    [string]$Session = "",
    [int]$Members = 0,
    [int]$Think = 1000,          # ms เวลาที่ผู้ใช้อ่านหน้า (+ สุ่มเพิ่ม 0-1000 ms)
    [int]$Sla = 3000,            # ms คำขอที่ช้ากว่านี้ถือว่า "ล้มเหลว"
    [int]$SlaP95 = 1500,         # ms เกณฑ์ p95 ต่อการเปิดหน้า ในสรุปผล
    [int]$PauseBetweenSec = 30,
    [string]$JMeter = "C:\Tool\apache-jmeter-5.6.3\bin\jmeter.bat"
)

$ErrorActionPreference = "Stop"
$Dir  = $PSScriptRoot
$Plan = Join-Path $Dir "thaiprompt.jmx"
$Out  = Join-Path $Dir ("results\" + (Get-Date -Format "yyyyMMdd-HHmmss"))

# ระดับโหลด: ผู้ใช้พร้อมกัน, ramp-up (วินาที), ระยะเวลา (วินาที, รวม ramp-up)
$Levels = @{
    smoke  = @{ Threads = 2;   RampUp = 1;  Duration = 30  }
    low    = @{ Threads = 10;  RampUp = 10; Duration = 60  }
    medium = @{ Threads = 30;  RampUp = 20; Duration = 120 }
    high   = @{ Threads = 60;  RampUp = 30; Duration = 180 }
    stress = @{ Threads = 120; RampUp = 60; Duration = 240 }
}

if (-not (Test-Path $JMeter)) { Write-Error "ไม่พบ jmeter.bat ที่ $JMeter (ใส่ -JMeter <path>)"; exit 1 }
if (-not (Test-Path $Plan))   { Write-Error "ไม่พบ test plan: $Plan"; exit 1 }

$uri   = [Uri]$Target
$proto = $uri.Scheme
$hostn = $uri.Host
$port  = $uri.Port
$cookieName = if ($proto -eq "https") { "__Secure-next-auth.session-token" } else { "next-auth.session-token" }
if (-not $Session) { $Members = 0 }
New-Item -ItemType Directory -Force -Path $Out | Out-Null

# ===== Warm-up: ปลุก serverless function + Neon (หลับเมื่อไม่มีคนใช้ ~5 นาที) ก่อนเริ่มวัด =====
Write-Host "Target: $Target" -ForegroundColor Cyan
1..5 | ForEach-Object {
    $sw = [Diagnostics.Stopwatch]::StartNew()
    try {
        $r = Invoke-WebRequest "$Target/api/health" -UseBasicParsing -TimeoutSec 30
        Write-Host ("warm-up /api/health {0} {1} ms" -f $r.StatusCode, $sw.ElapsedMilliseconds) -ForegroundColor DarkGray
    } catch { Write-Warning "warm-up failed: $($_.Exception.Message)" }
}

# ===== Pre-check: หน้าเว็บและ API ต้องตอบ 200 ก่อนเริ่มยิงโหลด =====
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36 ThaiPrompt-LoadTest"
foreach ($path in @("/", "/api/posts?limit=1")) {
    try {
        $r = Invoke-WebRequest "$Target$path" -UseBasicParsing -UserAgent $ua -TimeoutSec 30
        Write-Host ("pre-check GET {0} -> {1}" -f $path, $r.StatusCode) -ForegroundColor DarkGray
    } catch {
        $code = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }
        Write-Host ("pre-check GET {0} -> {1} {2}" -f $path, $code, $_.Exception.Message) -ForegroundColor Red
        if ($code -eq 403 -or $code -eq 429) {
            Write-Host "เว็บปฏิเสธคำขอจากเครื่องนี้ (มักเกิดจาก Vercel Firewall / Bot Protection / Attack Challenge Mode)" -ForegroundColor Yellow
            Write-Host "ตรวจที่ Vercel > Project > Firewall แล้วปิดโหมดท้าทายชั่วคราว หรือเพิ่มกฎ Bypass ให้ IP ของเครื่องนี้ (ดู docs/PERFORMANCE_TEST.md ข้อ 6)" -ForegroundColor Yellow
        }
        exit 1
    }
}

foreach ($id in $Scenarios) {
    $s = $Levels[$id]
    if (-not $s) { Write-Warning "ไม่รู้จักระดับ '$id' (ใช้ได้: smoke low medium high stress)"; continue }
    $jtl    = Join-Path $Out "$id.jtl"
    $report = Join-Path $Out "$id-report"
    Write-Host ""
    Write-Host "=== $id : $($s.Threads) visitors + $Members members, ramp-up $($s.RampUp)s, $($s.Duration)s ===" -ForegroundColor Cyan

    & $JMeter -n -t $Plan `
        "-Jprotocol=$proto" "-Jhost=$hostn" "-Jport=$port" `
        "-Jthreads=$($s.Threads)" "-Jmembers=$Members" "-Jsession=$Session" "-JcookieName=$cookieName" `
        "-Jrampup=$($s.RampUp)" "-Jduration=$($s.Duration)" "-Jthink=$Think" "-Jsla=$Sla" `
        -l $jtl -e -o $report -j (Join-Path $Out "$id-jmeter.log")
    if ($LASTEXITCODE -ne 0) { Write-Error "$id ล้มเหลว (exit code $LASTEXITCODE)"; exit 1 }

    # error เกินครึ่ง = ตั้งค่าผิด/เว็บบล็อก ไม่ควรเพิ่มโหลดต่อ → แสดงสาเหตุที่พบบ่อยแล้วหยุด
    $statsFile = Join-Path $report "statistics.json"
    if (Test-Path $statsFile) {
        $tot = (Get-Content $statsFile -Raw -Encoding UTF8 | ConvertFrom-Json).Total
        if ($tot.errorPct -gt 50) {
            Write-Host ("{0}: error {1:N1}% — หยุดก่อน สาเหตุที่พบบ่อย:" -f $id, $tot.errorPct) -ForegroundColor Red
            Import-Csv $jtl | Where-Object { $_.success -eq "false" } | Group-Object label, responseCode | Sort-Object Count -Descending | Select-Object -First 8 Count, Name | Format-Table -AutoSize
            break
        }
    }

    if ($id -ne $Scenarios[-1]) {
        Write-Host "พัก $PauseBetweenSec วินาที..." -ForegroundColor DarkGray
        Start-Sleep -Seconds $PauseBetweenSec
    }
}

# ===== สรุปผลระดับ "หน้า" (Transaction) เทียบเกณฑ์ =====
$summary = @()
foreach ($id in $Scenarios) {
    $f = Join-Path $Out "$id-report\statistics.json"
    if (-not (Test-Path $f)) { continue }
    $stats = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($p in $stats.PSObject.Properties) {
        $label = $p.Name; $v = $p.Value
        if ($label -notmatch '^(\d\d |M\d |Total$)') { continue }
        $pass = if ($label -eq "Total") { "-" } elseif ($v.pct2ResTime -le $SlaP95 -and $v.errorPct -lt 1) { "PASS" } else { "FAIL" }
        $summary += [pscustomobject]@{
            Level = $id; Transaction = $label; Samples = $v.sampleCount
            Avg_ms = [math]::Round($v.meanResTime); Median_ms = [math]::Round($v.medianResTime)
            P90_ms = [math]::Round($v.pct1ResTime); P95_ms = [math]::Round($v.pct2ResTime); P99_ms = [math]::Round($v.pct3ResTime)
            Max_ms = $v.maxResTime; Throughput_rps = [math]::Round($v.throughput, 2); Error_pct = [math]::Round($v.errorPct, 2)
            Pass = $pass
        }
    }
}
Write-Host ""
Write-Host "===== สรุป (เกณฑ์: p95 <= $SlaP95 ms ต่อการเปิดหน้า, error < 1%) =====" -ForegroundColor Yellow
$summary | Format-Table -AutoSize
$summary | Export-Csv (Join-Path $Out "summary.csv") -NoTypeInformation -Encoding UTF8
$fails = @($summary | Where-Object { $_.Pass -eq "FAIL" }).Count
Write-Host "ไม่ผ่านเกณฑ์ $fails รายการ" -ForegroundColor $(if ($fails) { "Red" } else { "Green" })
Write-Host "รายงาน HTML: $Out\<ระดับ>-report\index.html"
