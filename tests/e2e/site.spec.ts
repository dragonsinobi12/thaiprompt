import { expect, test, type TestInfo } from "@playwright/test";
import { autoDismissPicker, evidence, expectHeroDeck, expectHeroMoves, expectStripArrowsClear, expectTagsAligned, expectNoHorizontalScroll, loginDemo, watchConsole } from "./helpers";

/** ป้ายกำกับไม่ซ้ำ ใช้ตัวเลข 6 หลัก — ตัวอักษรสุ่มอาจถูกกฎ "ข้อความไม่สื่อความหมาย" จับ */
const uniq = (info: TestInfo) => `${info.project.name} ${String(Date.now() % 1_000_000).padStart(6, "0")}`;

test.beforeEach(async ({ page }) => {
  await autoDismissPicker(page);
});

/* ---------- ผู้เยี่ยมชม (ไม่สร้างข้อมูล รันกับเว็บจริงได้: --grep @readonly) ---------- */

test("E2E-01 หน้าแรกแสดงฟีด Prompt และไม่มีข้อผิดพลาด @readonly", async ({ page }, info) => {
  const errors = watchConsole(page);
  const again: string[] = [];
  page.on("request", (r) => r.url().includes("/api/posts?") && again.push(r.url()));
  const t0 = Date.now();
  await page.goto("/");
  // เปิดครั้งแรกต้องเป็นโทนมืด แม้เครื่องตั้งโทนสว่างไว้ (Playwright จำลองเครื่องโทนสว่าง)
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("link", { name: /ThaiPrompt — หน้าแรก/ }).first()).toBeVisible();
  const cards = page.locator('#feed a[href^="/post/"]');
  await expect(cards.first()).toBeVisible();
  info.annotations.push({ type: "load-ms", description: String(Date.now() - t0) });
  expect(await cards.count()).toBeGreaterThan(3);
  // การ์ดชุดแรกต้องมากับ HTML จากเซิร์ฟเวอร์ (ไม่ต้องรอ JavaScript) — แก้ปัญหา "หน้าแรกไม่เห็น Prompt" จากแบบสอบถาม
  const html = await (await page.request.get("/")).text();
  expect((html.match(/href="\/post\//g) ?? []).length).toBeGreaterThan(3);
  await expectNoHorizontalScroll(page);
  await evidence(page, info, "home");
  // เปิดหน้ามาต้องเห็นการ์ดโพสต์แถวแรกโดยไม่ต้องเลื่อน และป้ายบอกได้ว่าใช้กับ AI ตัวไหน
  const card = page.locator("#feed article").first();
  expect((await card.boundingBox())!.y).toBeLessThan(page.viewportSize()!.height);
  await expect(card).toContainText(/ใช้กับ \S+/);
  await expectTagsAligned(page);
  await expectStripArrowsClear(page);
  await expectHeroDeck(page);
  await expectHeroMoves(page);
  // การ์ดมากับหน้าแล้ว ผู้เยี่ยมชมจึงไม่ต้องโหลดรายการซ้ำ (เคยทำให้การ์ดสลับที่หลังเปิดหน้า)
  expect(again).toEqual([]);
  expect(errors, errors.join("\n")).toEqual([]);
});

test("E2E-02 ค้นหาภาษาไทยแล้วได้ผลลัพธ์ @readonly", async ({ page }, info) => {
  await page.goto("/");
  const box = page.getByLabel("ค้นหา Prompt").first();
  await box.fill("สรุป");
  await box.press("Enter");
  await expect(page.getByRole("heading", { name: "ผลการค้นหา" })).toBeVisible();
  await expect(page.locator('#feed a[href^="/post/"]').first()).toBeVisible();
  await evidence(page, info, "search");
  // พิมพ์ไม่ตรงกับโพสต์ไหนทั้งวลี ต้องได้โพสต์ใกล้เคียงพร้อมบอกให้รู้ ไม่ใช่หน้าว่าง
  await box.fill("เขียนอีเมลลูกค้า");
  await box.press("Enter");
  await expect(page.getByText("นี่คือโพสต์ที่ใกล้เคียง")).toBeVisible();
  await expect(page.locator('#feed a[href^="/post/"]').first()).toBeVisible();
});

test("E2E-16 คำค้นที่เว็บแนะนำ กดแล้วเจอโพสต์ทุกคำ @readonly", async ({ page }, info) => {
  await page.goto("/");
  const box = page.getByLabel("ค้นหา Prompt").first();
  await box.click();
  const list = page.getByRole("group", { name: "คำค้นที่แนะนำ" }).getByRole("button");
  await expect(list.first()).toBeVisible();
  await evidence(page, info, "suggestions");
  const words = await list.allInnerTexts();
  expect(words.length).toBeGreaterThan(3);
  for (const w of words) {
    await box.fill("");
    await box.click();
    await list.filter({ hasText: w }).first().click();
    await expect(page.getByRole("button", { name: `เลิกกรอง “${w}”` })).toBeVisible();
    await expect(page.locator('#feed a[href^="/post/"]').first(), w).toBeVisible();
    await expect(page.getByText("นี่คือโพสต์ที่ใกล้เคียง"), w).toHaveCount(0);
  }
});

test("E2E-03 เปิดโพสต์ คัดลอก Prompt และดูรูปเต็มจอ @readonly", async ({ page, context }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const first = page.locator('#feed a[href^="/post/"]').first();
  const href = await first.getAttribute("href");
  await page.goto(href!);
  await expect(page.locator("h1").first()).toBeVisible();
  const copy = page.getByRole("button", { name: /คัดลอก/ }).first();
  await copy.click();
  await expect(page.getByText(/คัดลอกแล้ว/).first()).toBeVisible();
  await evidence(page, info, "post-copied");
  // จอโน้ตบุ๊กที่มีแถบเบราว์เซอร์สูงราว 630 px คือกรณีที่รูปเคยตกขอบ จึงทดสอบที่ขนาดนั้นด้วย
  const full = page.viewportSize()!;
  const sizes = info.project.name === "desktop" ? [full, { width: 1366, height: 633 }] : [full];
  for (const post of ["p1", "p5"]) {
    for (const vp of sizes) {
      await page.setViewportSize(vp);
      await page.goto(`/post/${post}`);
      const open = page.getByRole("button", { name: "ดูรูปผลลัพธ์แบบเต็มจอ" });
      await open.click();
      const dialog = page.getByRole("dialog");
      const img = dialog.locator("img");
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
      const inside = async () => {
        const b = (await img.boundingBox())!;
        return b.x >= -1 && b.y >= -1 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1;
      };
      expect(await inside(), `${post} ${vp.width}x${vp.height}`).toBe(true);
      await evidence(page, info, `lightbox-${post}-${vp.height}`);
      const before = (await img.boundingBox())!.width;
      await dialog.getByRole("button", { name: "ขยาย" }).click();
      expect((await img.boundingBox())!.width).toBeGreaterThan(before * 1.2);
      await dialog.getByRole("button", { name: "พอดีจอ" }).click();
      expect(await inside()).toBe(true);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(open).toBeFocused();
    }
  }
});

test("E2E-17 เปิดโพสต์จากฟีดแล้วกดกลับ อยู่ตำแหน่งเดิม @readonly", async ({ page }, info) => {
  await page.goto("/");
  const card = page.locator('#feed a[href^="/post/"]').nth(7);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(200);
  const title = (await card.innerText()).trim();
  await card.click();
  await page.waitForURL(/\/post\//);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await page.getByRole("link", { name: "กลับไปหน้ารายการ" }).click();
  await expect(card).toBeVisible();
  const away = async (from: number) => Math.abs((await page.evaluate(() => scrollY)) - from);
  // รอให้หน้านิ่งก่อนวัด: เคยกลับมาถูกที่แล้วเลื่อนหนีไปในเสี้ยววินาทีถัดมา
  await page.waitForTimeout(800);
  expect(await away(y)).toBeLessThan(60);
  await evidence(page, info, "back-to-list");

  // กด "ดูเพิ่ม" แล้วเปิดใบท้าย ๆ กลับมาต้องได้การ์ดครบชุดเดิม ลำดับเดิม ด้วยปุ่มกลับของเบราว์เซอร์
  const cards = page.locator('#feed a[href^="/post/"]');
  const order = () => cards.evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  await page.getByRole("button", { name: "ดูเพิ่ม" }).click();
  await expect.poll(() => cards.count()).toBeGreaterThan(12);
  const before = await order();
  await cards.nth(12).scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const y2 = await page.evaluate(() => scrollY);
  await cards.nth(12).click();
  await page.waitForURL(new RegExp(before[12]!));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goBack();
  await expect(cards.nth(12)).toBeVisible();
  await page.waitForTimeout(800);
  expect(await order()).toEqual(before);
  expect(await away(y2)).toBeLessThan(60);
});

test("E2E-18 ทุกหน้าหลักอยู่กลางจอ ขอบซ้ายกับขวาเท่ากัน @readonly", async ({ page }) => {
  for (const path of ["/", "/trending", "/practice", "/rewards", "/post/p3", "/guidelines", "/terms", "/privacy", "/login"]) {
    await page.goto(path);
    const m = await page.evaluate(() => {
      const r = document.getElementById("main")!.getBoundingClientRect();
      return { left: r.left, right: document.documentElement.clientWidth - r.right };
    });
    expect(Math.abs(m.left - m.right), path).toBeLessThanOrEqual(1);
    await expectNoHorizontalScroll(page);
  }
});

test("E2E-04 หน้ามาแรงแสดงอันดับ 1–3 @readonly", async ({ page }, info) => {
  await page.goto("/trending");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("วันนี้ใช้ Prompt อะไรดี");
  const cards = page.locator('a[href^="/post/"]');
  await expect(cards.first()).toBeVisible();
  // ทุกอันดับอยู่ในตารางเดียวกัน ขนาดเท่ากันทุกใบ แถวละ 4 (มือถือแถวละ 2) 3 อันดับแรกต่างที่กรอบโลหะ
  await expect.poll(async () => cards.nth(0).evaluate((e) => getComputedStyle(e).transform)).toBe("none");
  const boxes = await cards.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(2);
  const perRow = info.project.name === "desktop" ? 4 : 2;
  expect(boxes.length % perRow, "แถวสุดท้ายต้องเต็มแถว").toBe(0);
  const rowStep = boxes[perRow].y - boxes[0].y;
  boxes.forEach((b, i) => {
    near(b.width, boxes[3].width);
    near(b.height, boxes[3].height);
    near(b.x, boxes[i % perRow].x);
    near(b.y, boxes[0].y + Math.floor(i / perRow) * rowStep);
  });
  near(rowStep - boxes[0].height, boxes[1].x - boxes[0].x - boxes[0].width);
  // ไฟ แสงเรือง และแสงรอบกรอบต้องขยับจริง (รวมเครื่องที่ตั้งค่าลดการเคลื่อนไหว ซึ่งช้าลงแต่ไม่หยุด)
  const slowest = () => page.evaluate(() => Math.min(...document.getAnimations().filter((a) => ["flame-sway", "ember-breathe", "metal-orbit"].includes((a as CSSAnimation).animationName)).map((a) => Number(a.effect!.getTiming().duration))));
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    await expect.poll(slowest).toBeGreaterThan(1000);
    expect(await slowest()).toBeLessThan(20_000);
  }
  for (const n of [1, 2, 3]) {
    await expect(cards.nth(n - 1)).toContainText(`มาแรงอันดับ ${n}`);
    await expect(page.locator(".metal-chip").nth(n - 1)).toHaveText(`#${n}`);
    await expect(page.locator(".metal-chip").nth(n - 1)).toBeVisible();
  }
  await expect(page.locator(".metal-chip")).toHaveCount(3);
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

test("E2E-21 ลิงก์ที่ไม่มีอยู่ แสดงหน้าภาษาไทยพร้อมทางไปต่อ @readonly", async ({ page }, info) => {
  for (const path of ["/post/ไม่มีโพสต์นี้", "/ลิงก์ผิด", "/u/no_such_user"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "ไม่เจอหน้านี้" })).toBeVisible();
    // หน้าที่มีโครงระหว่างโหลดเริ่มส่งข้อมูลไปแล้ว สถานะจึงเป็น 200 แต่ต้องบอก Google ไม่ให้เก็บ
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  }
  expect((await page.request.get("/ลิงก์ผิด")).status()).toBe(404);
  await evidence(page, info, "not-found");
  await page.getByRole("link", { name: "ดูคลัง Prompt" }).click();
  await expect(page.locator('#feed a[href^="/post/"]').first()).toBeVisible();
});

test("E2E-22 ช่องกรอกบนมือถือตัวหนังสือไม่เล็กกว่า 16px และปุ่มกดได้ง่าย @readonly", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "เฉพาะมือถือ: iPhone จะซูมหน้าเองถ้าช่องกรอกเล็กกว่านี้");
  for (const path of ["/", "/practice", "/post/p1", "/trending"]) {
    await page.goto(path);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("input:not([type=file]):not([type=checkbox]), textarea, select")].filter((e) => e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.getAttribute("aria-label") ?? e.id ?? e.tagName),
    );
    expect(small, path).toEqual([]);
    const tight = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("main button, header button, nav[aria-label*='มือถือ'] a")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && Math.min(r.width, r.height) < 24; }).map((e) => (e.getAttribute("aria-label") ?? e.innerText).slice(0, 30)),
    );
    expect(tight, `${path} ปุ่มเล็กกว่า 24px`).toEqual([]);
  }
});

test("E2E-13 โพสต์ที่ทดสอบแล้วแสดงรุ่น AI และคำตอบจริง @readonly", async ({ page }, info) => {
  await page.goto("/post/p1");
  await expect(page.getByRole("heading", { name: "ผลทดสอบจริง" })).toBeVisible();
  await evidence(page, info, "evidence");
});

/* ---------- สมาชิก (สร้างข้อมูล — ทดสอบในเครื่อง/CI เท่านั้น) ---------- */

test("E2E-08 สมัคร → ยอมรับเงื่อนไข → เขียนและเผยแพร่ Prompt จบในหน้าเดียว", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e ${stamp}`);
  await page.goto("/create");
  await page.locator("#cTitle").fill(`สรุปรายงานประชุม E2E ${stamp}`);
  await page.locator("#cBody").fill("คุณคือเลขานุการ ช่วยสรุปรายงานประชุม [วางเนื้อหา] เป็นหัวข้อย่อยไม่เกิน 7 ข้อ ห้ามเพิ่มข้อมูลที่ไม่มี" + ` (${stamp})`);
  // หมวดหมู่กับอาชีพเลือกให้จากข้อความ ผู้ใช้เหลือแค่บอกว่าใช้กับ AI ตัวไหน
  await expect(page.locator("#cCategory")).not.toHaveValue("");
  await expect(page.locator("#cProfs").getByRole("button", { name: /^เอา.+ออก$/ }).first()).toBeVisible();
  await expect(page.getByText("เหลืออีก 1 อย่าง: AI ที่ใช้")).toBeVisible();
  await page.getByRole("radiogroup", { name: "ใช้กับ AI ตัวไหน" }).getByRole("radio", { name: "ChatGPT" }).click();
  await evidence(page, info, "create-form");
  await page.getByRole("button", { name: /^เผยแพร่$/ }).click();
  await page.waitForURL(/\/post\//, { timeout: 30_000 });
  await expect(page.getByText(`สรุปรายงานประชุม E2E ${stamp}`).first()).toBeVisible();
  await evidence(page, info, "published");
});

test("E2E-09 โพสต์ที่มีข้อมูลส่วนบุคคลถูกส่งให้ผู้ดูแลตรวจ", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e pii ${stamp}`);
  await page.goto("/create");
  await page.locator("#cTitle").fill(`ข้อความติดต่อลูกค้า ${stamp}`);
  await page.locator("#cBody").fill("คุณคือแอดมินร้าน ช่วยเขียนข้อความถึงลูกค้า ให้โทรกลับที่ 0812345678 ห้ามใช้คำหยาบ" + ` (${stamp})`);
  await page.getByRole("radiogroup", { name: "ใช้กับ AI ตัวไหน" }).getByRole("radio", { name: "ChatGPT" }).click();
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

  // การ์ดหน้าแรกเป็นชุดที่ใช้ร่วมกันทุกคน แต่ต้องเห็นว่าใบไหนที่เราบันทึกไว้ โดยลำดับไม่สลับ
  await page.goto("/");
  const href = await page.locator("#feed article h3 a").nth(2).getAttribute("href");
  const card = page.locator("#feed article", { has: page.locator(`h3 a[href="${href}"]`) });
  await card.getByRole("button", { name: "บันทึก", exact: true }).click();
  await expect(card.getByRole("button", { name: "บันทึกแล้ว" })).toBeVisible();
  await page.reload({ waitUntil: "commit" });
  const order = () => page.locator("#feed article h3 a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  await expect(card).toBeVisible();
  const atFirst = await order();
  await expect(card.getByRole("button", { name: "บันทึกแล้ว" })).toBeVisible();
  expect(await order()).toEqual(atFirst);
});

test("E2E-19 แนะนำสกิลเสริม AI ในหน้าเดียว มีวิธีติดตั้งเตรียมให้", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e skill ${stamp}`);
  await page.goto("/create");
  await page.getByRole("radiogroup", { name: "จะโพสต์อะไร" }).getByRole("radio", { name: "สกิลเสริม AI" }).click();
  await page.locator("#cLink").fill("https://github.com/anthropics/skills/tree/main/skills/pptx");
  await page.locator("#cTitle").fill(`Skill ทำสไลด์ E2E ${stamp}`);
  await page.locator("#cBody").fill(`ช่วยให้ Claude ทำสไลด์เป็นไฟล์ .pptx ที่แก้ต่อได้ เหมาะกับครูที่ทำสื่อการสอน (${stamp})`);
  await page.getByRole("radiogroup", { name: "ใช้กับ AI ตัวไหน" }).getByRole("radio", { name: "Claude" }).click();
  // วิธีติดตั้งเตรียมให้ตาม AI ที่เลือก ไม่ต้องพิมพ์เอง
  await expect(page.getByText(/^เหลืออีก/)).toHaveCount(0);
  await evidence(page, info, "create-skill");
  await page.getByRole("button", { name: /^เผยแพร่$/ }).click();
  await expect(page.getByRole("heading", { name: "วิธีติดตั้งแบบง่าย" }).or(page.getByText("ส่งให้ผู้ดูแลตรวจแล้ว"))).toBeVisible({ timeout: 30_000 });
  await evidence(page, info, "skill-sent");
});

test("E2E-20 กดเผยแพร่ทั้งที่ยังไม่ครบ พาไปช่องที่ขาด และฉบับร่างไม่หาย", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e draft ${stamp}`);
  await page.goto("/create");
  await page.locator("#cTitle").fill(`ร่างประกาศร้าน ${stamp}`);
  await page.getByRole("button", { name: /^เผยแพร่$/ }).click();
  await expect(page.locator("#cBody")).toBeFocused();
  await expect(page.locator("#cBody")).toHaveAttribute("aria-invalid", "true");
  await evidence(page, info, "missing-field");
  await page.waitForTimeout(800);
  await page.goto("/");
  await page.goto("/create");
  await expect(page.locator("#cTitle")).toHaveValue(`ร่างประกาศร้าน ${stamp}`);
});

test("E2E-23 หน้ารางวัลไม่ล้นจอเล็ก และสลับช่วงอันดับเร็ว ๆ ได้ข้อมูลของช่วงที่เลือก @readonly", async ({ page }) => {
  await page.route("**/api/leaderboard?period=month", async (r) => {
    await new Promise((k) => setTimeout(k, 1200));
    await r.fulfill({ json: [{ id: "x", name: "คำตอบที่มาช้า", handle: "x", image: null, points: 1, level: 1 }] });
  });
  await page.goto("/rewards");
  const size = page.viewportSize()!;
  for (const width of [320, 360, 375]) {
    await page.setViewportSize({ width, height: 740 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: `กว้าง ${width}` }).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize(size);
  const late = page.waitForResponse(/period=month/);
  await page.getByRole("button", { name: "30 วัน" }).click();
  await page.getByRole("button", { name: "ตลอดกาล" }).click();
  await late;
  await page.waitForTimeout(300);
  await expect(page.getByText("คำตอบที่มาช้า")).toHaveCount(0);
});

test("E2E-24 เน็ตหลุดระหว่างค้นหา บอกให้รู้และกดลองใหม่ได้ @readonly", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#feed article").first()).toBeVisible();
  await page.route("**/api/posts?*", (r) => r.abort());
  const box = page.getByLabel("ค้นหา Prompt").first();
  await box.fill("สรุป");
  await box.press("Enter");
  await expect(page.locator("#feed").getByRole("alert")).toBeVisible();
  await expect(page.locator("#feed article")).toHaveCount(0);
  await page.unroute("**/api/posts?*");
  await page.getByRole("button", { name: "ลองใหม่" }).click();
  await expect(page.locator("#feed article").first()).toBeVisible();
});

test("E2E-25 พิมพ์ในช่องรายงานได้ต่อเนื่อง กด Tab ไม่หลุดกล่อง และปิดแล้วกลับมาที่ปุ่มเดิม", async ({ page }, info) => {
  await loginDemo(page, `e2e report ${uniq(info)}`);
  await page.goto("/post/p3");
  const open = page.getByRole("button", { name: "รายงานโพสต์" });
  await open.click();
  const dialog = page.getByRole("dialog");
  const box = dialog.locator("textarea");
  await box.click();
  await page.keyboard.type("ลองพิมพ์ต่อกัน");
  await expect(box).toHaveValue("ลองพิมพ์ต่อกัน");
  for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});

test("E2E-26 แก้ไขโพสต์แล้วกดลบรูป รูปหายจริง และบันทึกเกิน 30 โพสต์เปิดดูได้ครบ", async ({ page }, info) => {
  const stamp = uniq(info);
  await loginDemo(page, `e2e image ${stamp}`);
  await page.goto("/create");
  await page.locator("#cTitle").fill(`โพสต์มีรูป ${stamp}`);
  await page.locator("#cBody").fill(`คุณคือครูภาษาไทย ช่วยอธิบายสำนวนไทยเรื่องที่ ${stamp} ให้เข้าใจง่าย เป็นข้อ ๆ ไม่เกิน 5 ข้อ`);
  await page.getByRole("radiogroup", { name: "ใช้กับ AI ตัวไหน" }).getByRole("radio", { name: "ChatGPT" }).click();
  await page.locator('input[type="file"]').setInputFiles("public/images/posts/card/p1.webp");
  await expect(page.getByAltText("รูปที่แนบ")).toBeVisible();
  await page.getByRole("button", { name: /^เผยแพร่$/ }).click();
  await page.waitForURL("**/post/**");
  const id = page.url().split("/post/")[1];
  const image = async () => (await (await page.request.get(`/api/posts/${id}`)).json()).image;
  expect(await image()).toBeTruthy();
  await page.getByRole("button", { name: "แก้ไขโพสต์" }).click();
  await page.getByRole("button", { name: "ลบรูป" }).click();
  await page.getByRole("button", { name: /^บันทึก/ }).last().click();
  await page.waitForURL("**/post/**");
  expect(await image()).toBeNull();

  const origin = new URL(page.url()).origin;
  // สองหน้านี้แคชคนละเวลาได้ จึงอาจมีโพสต์ซ้ำกัน นับเฉพาะที่ไม่ซ้ำ
  const pages = await Promise.all([0, 30].map(async (c) => (await (await page.request.get(`/api/posts?limit=30&sort=new&cursor=${c}`)).json()).items));
  const ids = [...new Set<string>(pages.flat().map((p: { id: string }) => p.id))].slice(0, 33);
  expect(ids.length).toBeGreaterThan(30);
  for (const x of ids) expect((await page.request.post(`/api/posts/${x}/bookmark`, { headers: { origin }, data: { saved: true } })).ok()).toBe(true);
  await page.goto("/saved");
  await expect(page.locator("article")).toHaveCount(30);
  await page.getByRole("button", { name: "ดูเพิ่ม" }).click();
  await expect(page.locator("article")).toHaveCount(ids.length);
});

test("E2E-27 กดที่ข้อความแล้วไม่มีขีดกะพริบ แต่ช่องพิมพ์ยังมี @readonly", async ({ page }) => {
  for (const path of ["/", "/trending", "/rewards", "/practice", "/guidelines", "/login"]) {
    await page.goto(path);
    const r = await page.evaluate(() => {
      const typing = "input, textarea, select";
      const caret = (e: Element) => getComputedStyle(e).caretColor;
      const clear = (e: Element) => caret(e) === "rgba(0, 0, 0, 0)";
      const all = [...document.body.querySelectorAll("*")];
      return { shown: all.filter((e) => !e.matches(typing) && !e.closest(typing) && !clear(e)).length, hidden: all.filter((e) => e.matches(typing) && clear(e)).length };
    });
    expect(r, path).toEqual({ shown: 0, hidden: 0 });
  }
});
