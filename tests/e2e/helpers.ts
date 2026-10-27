import { expect, type Page, type TestInfo } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

export const SHOTS = join("test-evidence", "e2e", "screenshots");

/** เก็บภาพหน้าจอเป็นหลักฐาน ชื่อไฟล์ = <อุปกรณ์>-<รหัสกรณี>-<ชื่อ>.png */
export async function evidence(page: Page, info: TestInfo, name: string) {
  mkdirSync(SHOTS, { recursive: true });
  const id = info.title.match(/E2E-\d+/)?.[0] ?? "E2E";
  const file = join(SHOTS, `${info.project.name}-${id}-${name}.png`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: file, fullPage: false, animations: "disabled" });
  await info.attach(name, { path: file, contentType: "image/png" });
}

/** ตรวจว่าไม่มี error ใน console ระหว่างกรณีทดสอบ */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon|Failed to load resource: the server responded with a status of 40[134]/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

/** หน้าไม่ล้นจอแนวนอน (ปัญหาที่พบบ่อยบนมือถือ) */
export async function expectNoHorizontalScroll(page: Page) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over, "หน้ากว้างเกินจอ (มี scroll แนวนอน)").toBeLessThanOrEqual(1);
}

/** ปิดหน้าต่างแนะนำ "คุณทำงานอะไร?" อัตโนมัติถ้าเด้งขึ้นมาระหว่างทดสอบ (ผู้ใช้ใหม่จะเห็นครั้งแรก) */
export async function autoDismissPicker(page: Page) {
  await page.addLocatorHandler(page.getByRole("heading", { name: "คุณทำงานอะไร?" }), async () => {
    await page.getByRole("button", { name: "ปิด" }).first().click();
  });
}

/** ล็อกอินด้วยโหมดทดสอบ แล้วยอมรับเงื่อนไขในหน้า /welcome */
export async function loginDemo(page: Page, name: string) {
  await autoDismissPicker(page);
  await page.goto("/login");
  const input = page.getByLabel("ชื่อสำหรับบัญชีทดสอบ");
  await expect(input).toBeVisible();
  await input.fill(name);
  await page.getByRole("button", { name: "เข้าสู่ระบบทดสอบ" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20_000 });
  await page.waitForLoadState("networkidle");
  if (!page.url().includes("/welcome")) await page.goto("/welcome");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /เริ่มใช้งาน ThaiPrompt|ยอมรับและใช้งานต่อ/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/welcome"), { timeout: 20_000 });
}
