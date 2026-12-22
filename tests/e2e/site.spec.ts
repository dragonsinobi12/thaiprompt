import { expect, test, type TestInfo } from "@playwright/test";
import { autoDismissPicker, evidence, expectNoHorizontalScroll, loginDemo, watchConsole } from "./helpers";

/** ป้ายกำกับไม่ซ้ำ ใช้ตัวเลข 6 หลัก — ตัวอักษรสุ่มอาจถูกกฎ "ข้อความไม่สื่อความหมาย" จับ */
const uniq = (info: TestInfo) => `${info.project.name} ${String(Date.now() % 1_000_000).padStart(6, "0")}`;

test.beforeEach(async ({ page }) => {
  await autoDismissPicker(page);
});

/* ---------- ผู้เยี่ยมชม (ไม่สร้างข้อมูล รันกับเว็บจริงได้: --grep @readonly) ---------- */

test("E2E-01 หน้าแรกแสดงฟีด Prompt และไม่มีข้อผิดพลาด @readonly", async ({ page }, info) => {
  const errors = watchConsole(page);
  const t0 = Date.now();
  await page.goto("/");
  // เปิดครั้งแรกต้องเป็นโทนมืด แม้เครื่องตั้งโทนสว่างไว้ (Playwright จำลองเครื่องโทนสว่าง)
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("link", { name: /ThaiPrompt — หน้าแรก/ }).first()).toBeVisible();
  const cards = page.locator('a[href^="/post/"]');
  await expect(cards.first()).toBeVisible();
  info.annotations.push({ type: "load-ms", description: String(Date.now() - t0) });
  expect(await cards.count()).toBeGreaterThan(3);
  // การ์ดชุดแรกต้องมากับ HTML จากเซิร์ฟเวอร์ (ไม่ต้องรอ JavaScript) — แก้ปัญหา "หน้าแรกไม่เห็น Prompt" จากแบบสอบถาม
  const html = await (await page.request.get("/")).text();
  expect((html.match(/href="\/post\//g) ?? []).length).toBeGreaterThan(3);
  await expectNoHorizontalScroll(page);
  await evidence(page, info, "home");
  expect(errors, errors.join("\n")).toEqual([]);
});

test("E2E-02 ค้นหาภาษาไทยแล้วได้ผลลัพธ์ @readonly", async ({ page }, info) => {
  await page.goto("/");
  const box = page.getByLabel("ค้นหา Prompt").first();
  await box.fill("สรุป");
  await box.press("Enter");
  await expect(page.locator('a[href^="/post/"]').first()).toBeVisible();
  await evidence(page, info, "search");
});

test("E2E-03 เปิดโพสต์ คัดลอก Prompt และดูรูปเต็มจอ @readonly", async ({ page, context }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const first = page.locator('a[href^="/post/"]').first();
  const href = await first.getAttribute("href");
  await page.goto(href!);
  await expect(page.locator("h1").first()).toBeVisible();
  const copy = page.getByRole("button", { name: /คัดลอก/ }).first();
  await copy.click();
  await expect(page.getByText(/คัดลอกแล้ว/).first()).toBeVisible();
  await evidence(page, info, "post-copied");
  const zoom = page.getByRole("button", { name: "ดูรูปผลลัพธ์แบบเต็มจอ" });
  if (await zoom.count()) {
    await zoom.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // รูปต้องอยู่ในจอทั้งหมด (เคยเป็นบั๊กรูปตกขอบ)
    const box = await dialog.locator("img").first().boundingBox();
    const vp = page.viewportSize()!;
    expect(box && box.y >= 0 && box.y + box.height <= vp.height + 1).toBeTruthy();
    await evidence(page, info, "lightbox");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
});

test("E2E-04 หน้ามาแรงแสดงอันดับ 1–3 @readonly", async ({ page }, info) => {
  await page.goto("/trending");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("วันนี้ใช้ Prompt อะไรดี");
  const cards = page.locator('a[href^="/post/"]');
  await expect(cards.first()).toBeVisible();
  // ทุกอันดับขนาดเท่ากัน อันดับ 1-4 อยู่แถวเดียวกันบนคอม และไม่มีกล่องชวนโพสต์คั่น
  const boxes = await Promise.all([0, 1, 2, 3, 4].map((i) => cards.nth(i).boundingBox()));
  for (const b of boxes) expect(Math.abs(b!.width - boxes[0]!.width) + Math.abs(b!.height - boxes[0]!.height)).toBeLessThan(2);
  if (info.project.name === "desktop") {
    for (const b of boxes.slice(0, 4)) expect(Math.abs(b!.y - boxes[0]!.y)).toBeLessThan(2);
    expect(boxes[4]!.y).toBeGreaterThan(boxes[0]!.y + 50);
  }
  for (const n of [1, 2, 3]) await expect(page.getByText(`มาแรงอันดับ ${n}`).last()).toBeVisible();
  await expect(page.getByText("แบ่งปัน Prompt ของคุณ")).toHaveCount(0);
  // ชื่อ AI บนการ์ดต้องอ่านได้เต็ม ไม่ถูกตัดเป็น "Chat…"
  expect(await cards.locator("span.truncate").evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent))).toEqual([]);
  await expectNoHorizontalScroll(page);
  await evidence(page, info, "trending");
});

test("E2E-05 หน้ารางวัลและอันดับ @readonly", async ({ page }, info) => {
  await page.goto("/rewards");
  await expect(page.getByText(/เลเวล|XP/).first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  await evidence(page, info, "rewards");
});

test("E2E-06 ผู้เยี่ยมชมกดสร้างโพสต์ → ถูกพาไปหน้าเข้าสู่ระบบ @readonly", async ({ page }, info) => {
  await page.goto("/create");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("button", { name: /Google|Facebook|LINE|เข้าสู่ระบบ/ }).first()).toBeVisible();
  await evidence(page, info, "login-required");
});

test("E2E-07 โหมดฝึกตรวจองค์ประกอบ Prompt ทันที @readonly", async ({ page }, info) => {
  await page.goto("/practice");
  const area = page.locator("textarea").first();
  await area.fill("คุณคือแอดมินร้านกาแฟ ช่วยเขียนประกาศถึงลูกค้า [รายละเอียด] ไม่เกิน 5 บรรทัด ห้ามใช้คำหยาบ");
  await page.getByRole("button", { name: "ตรวจ Prompt ของฉัน" }).click();
  await expect(page.getByText("พบในข้อความของคุณแล้ว").first()).toBeVisible();
  await page.getByRole("button", { name: "ดูตัวอย่าง Prompt ที่ครบองค์ประกอบ" }).click();
  await evidence(page, info, "practice");
});

test("E2E-11 ค้นหาตามอาชีพ แล้วเปิดตัวกรองเพิ่มเติมและล้างได้ @readonly", async ({ page }, info) => {
  await page.goto("/");
  await page.locator('section[aria-labelledby="prof-h"]').getByRole("button", { name: "กฎหมาย" }).click();
  await expect(page.getByRole("heading", { name: "Prompt สำหรับนักกฎหมาย / ทนายความ" })).toBeVisible();
  await expect(page.locator('#feed a[href="/post/p43"]')).toBeVisible();
  await evidence(page, info, "profession");
  await page.getByRole("button", { name: /ตัวกรองเพิ่มเติม/ }).click();
  await page.getByRole("radio", { name: "งาน/เอกสาร" }).click();
  await evidence(page, info, "filters");
  await page.getByRole("button", { name: "ดูผลลัพธ์" }).click();
  await expect(page.getByRole("button", { name: "เลิกกรอง งาน/เอกสาร" })).toBeVisible();
  await page.getByRole("button", { name: "ล้างทั้งหมด" }).first().click();
  await expect(page.getByRole("heading", { name: "Prompt และสกิลเสริม AI แนะนำ" })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("E2E-15 เปลี่ยนเป็นโทนสว่างแล้วระบบจำไว้ @readonly", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^ธีม: โหมดกลางคืน/ }).first().click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: /^ธีม: โหมดกลางวัน/ }).first()).toBeVisible();
  await evidence(page, info, "light-theme");
});

test("E2E-14 เลือกอาชีพอื่นๆ แล้วเปิดโพสต์สกิลเสริม AI เห็นวิธีติดตั้ง @readonly", async ({ page }, info) => {
  await page.goto("/");
  await page.locator('section[aria-labelledby="prof-h"]').getByRole("button", { name: "อาชีพอื่นๆ" }).click();
  await expect(page.getByRole("heading", { name: "Prompt สำหรับอาชีพอื่นๆ" })).toBeVisible();
  await expect(page.locator('#feed a[href="/post/p49"]').first()).toBeVisible();
  await page.getByRole("button", { name: /ตัวกรองเพิ่มเติม/ }).click();
  await page.getByRole("radio", { name: "สกิลเสริม AI" }).click();
  await page.getByRole("button", { name: "ดูผลลัพธ์" }).click();
  await evidence(page, info, "other-profession-skill");
  await page.locator('#feed a[href="/post/k5"]').first().click();
  await expect(page.getByRole("heading", { name: "วิธีติดตั้งแบบง่าย" })).toBeVisible();
  await expect(page.getByText("Skill คืออะไร")).toBeVisible();
  await expectNoHorizontalScroll(page);
  await evidence(page, info, "skill-post");
});

test("E2E-12 หน้าเกณฑ์คัดกรองแสดงตัวอย่างผลตัดสินและความแม่นยำ @readonly", async ({ page }, info) => {
  await page.goto("/guidelines");
  for (const v of ["เผยแพร่ทันที", "ผู้ดูแลตรวจก่อน", "ไม่เผยแพร่"]) await expect(page.getByText(v, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "แม่นยำแค่ไหน" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await evidence(page, info, "guidelines");
});

test("E2E-13 โพสต์ที่ทดสอบแล้วแสดงรุ่น AI และคำตอบจริง @readonly", async ({ page }, info) => {
  await page.goto("/post/p1");
  await expect(page.getByRole("heading", { name: "ผลทดสอบจริง" })).toBeVisible();
  await evidence(page, info, "evidence");
});

/* ---------- สมาชิก (สร้างข้อมูล — ทดสอบในเครื่อง/CI เท่านั้น) ---------- */

test("E2E-08 สมัคร → ยอมรับเงื่อนไข → สร้างโพสต์ผ่านตัวช่วย 4 ขั้น → เผยแพร่", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e ${stamp}`);
  await page.goto("/create");
  await page.getByRole("button", { name: /^Prompt/ }).first().click();
  await page.getByRole("button", { name: /ถัดไป/ }).click();
  await page.locator("#cTitle").fill(`สรุปรายงานประชุม E2E ${stamp}`);
  await page.locator("#cBody").fill("คุณคือเลขานุการ ช่วยสรุปรายงานประชุม [วางเนื้อหา] เป็นหัวข้อย่อยไม่เกิน 7 ข้อ ห้ามเพิ่มข้อมูลที่ไม่มี" + ` (${stamp})`);
  await evidence(page, info, "wizard-content");
  await page.getByRole("button", { name: /ถัดไป/ }).click();
  await page.getByRole("button", { name: /พนักงาน|ออฟฟิศ/ }).first().click();
  await page.getByRole("radiogroup", { name: "หมวดหมู่การใช้งาน" }).getByRole("radio").first().click();
  await page.getByRole("radiogroup", { name: "ใช้กับ AI ตัวไหน" }).getByRole("radio").first().click();
  await page.getByRole("button", { name: /ถัดไป/ }).click();
  await evidence(page, info, "wizard-review");
  await page.getByRole("button", { name: /^เผยแพร่$/ }).click();
  await page.waitForURL(/\/post\//, { timeout: 30_000 });
  await expect(page.getByText(`สรุปรายงานประชุม E2E ${stamp}`).first()).toBeVisible();
  await evidence(page, info, "published");
});

test("E2E-09 โพสต์ที่มีข้อมูลส่วนบุคคลถูกส่งให้ผู้ดูแลตรวจ", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e pii ${stamp}`);
  await page.goto("/create");
  await page.getByRole("button", { name: /^Prompt/ }).first().click();
  await page.getByRole("button", { name: /ถัดไป/ }).click();
  await page.locator("#cTitle").fill(`ข้อความติดต่อลูกค้า ${stamp}`);
  await page.locator("#cBody").fill("คุณคือแอดมินร้าน ช่วยเขียนข้อความถึงลูกค้า ให้โทรกลับที่ 0812345678 ห้ามใช้คำหยาบ" + ` (${stamp})`);
  await page.getByRole("button", { name: /ถัดไป/ }).click();
  await page.getByRole("button", { name: /พนักงาน|ออฟฟิศ/ }).first().click();
  await page.getByRole("radiogroup", { name: "หมวดหมู่การใช้งาน" }).getByRole("radio").first().click();
  await page.getByRole("radiogroup", { name: "ใช้กับ AI ตัวไหน" }).getByRole("radio").first().click();
  await page.getByRole("button", { name: /ถัดไป/ }).click();
  await page.getByRole("button", { name: /^เผยแพร่$/ }).click();
  await expect(page.getByText("ส่งให้ผู้ดูแลตรวจแล้ว")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/ข้อมูลส่วนบุคคล|เบอร์โทร/).first()).toBeVisible();
  await evidence(page, info, "pending-review");
});

test("E2E-10 ให้ดาวและบันทึกโพสต์ แล้วเห็นในหน้าที่บันทึกไว้", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e rate ${stamp}`);
  await page.goto("/post/p1");
  await page.getByRole("button", { name: "5 ดาว" }).click();
  await expect(page.getByText(/ให้คะแนนแล้ว|ขอบคุณ|5 ดาว/).first()).toBeVisible();
  await page.getByRole("button", { name: /^บันทึก/ }).first().click();
  await evidence(page, info, "rated-saved");
  await page.goto("/saved");
  await expect(page.locator('a[href="/post/p1"]').first()).toBeVisible();
  await evidence(page, info, "saved-list");
});
