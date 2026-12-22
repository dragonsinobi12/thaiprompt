import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-End Test ด้วยเบราว์เซอร์จริง (Chromium) ทั้งจอคอมพิวเตอร์และมือถือ
 *   npm run test:e2e                              → ทดสอบ http://localhost:3000 (ต้องเปิด ENABLE_DEMO_LOGIN=true)
 *   E2E_BASE=https://thaiprompt.vercel.app npm run test:e2e -- --grep @readonly   → ทดสอบเว็บจริงแบบไม่สร้างข้อมูล
 * หลักฐาน: ภาพหน้าจอทุกกรณีที่ test-evidence/e2e/screenshots และผลรวมที่ test-evidence/e2e/results.json
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["json", { outputFile: "test-evidence/e2e/results.json" }]],
  outputDir: "test-results/e2e",
  use: {
    baseURL: process.env.E2E_BASE || "http://localhost:3000",
    // ใช้ Chrome/Edge ที่ติดตั้งในเครื่องแทนการดาวน์โหลดเบราว์เซอร์: E2E_CHANNEL=chrome
    channel: process.env.E2E_CHANNEL || undefined,
    // กดไม่ได้ภายใน 10 วินาที = ล้มเหลวทันที ไม่ต้องรอจนหมดเวลาทั้งกรณี
    actionTimeout: 10_000,
    locale: "th-TH",
    timezoneId: "Asia/Bangkok",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 820 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
