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
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over, "หน้ากว้างเกินจอ (มี scroll แนวนอน)").toBeLessThanOrEqual(1);
}

/** ป้ายของการ์ดในแถวเดียวกันต้องอยู่แนวเดียวกัน ไม่ว่าชื่อโพสต์จะยาวกี่บรรทัด */
export async function expectTagsAligned(page: Page) {
  const gaps = await page.locator("#feed article").evaluateAll((cards) => {
    const rows: Record<string, number[]> = {};
    for (const c of cards) {
      const tag = [...c.querySelectorAll("span.sr-only")].find((s) => s.textContent?.startsWith("ใช้กับ"))?.closest(".inline-flex");
      if (tag) (rows[Math.round(c.getBoundingClientRect().top)] ??= []).push(tag.getBoundingClientRect().top);
    }
    return Object.values(rows).map((tops) => Math.max(...tops) - Math.min(...tops));
  });
  expect(gaps.length).toBeGreaterThan(0);
  expect(Math.max(...gaps), "ป้ายของการ์ดแถวเดียวกันต้องตรงแนวกัน").toBeLessThanOrEqual(1);
}

/** ปุ่มเลื่อนแถวอาชีพ (จอคอม): ต้องไม่ทับไอคอนหรือชื่ออาชีพ ทั้งต้นแถวและท้ายแถว และต้องเลื่อนถึงอาชีพสุดท้าย */
export async function expectStripArrowsClear(page: Page) {
  const strip = page.locator('section[aria-labelledby="prof-h"]');
  const next = strip.getByRole("button", { name: "เลื่อนไปทางขวา" });
  const prev = strip.getByRole("button", { name: "เลื่อนไปทางซ้าย" });
  if (!(await next.isVisible())) return;
  const overlaps = () =>
    strip.evaluate((s) => {
      const row = s.querySelector('[role="group"]')!;
      const view = row.getBoundingClientRect();
      const arrows = [...s.querySelectorAll('[aria-label^="เลื่อนไปทาง"]')].map((a) => a.getBoundingClientRect());
      return [...row.children].filter((c) => {
        const r = c.getBoundingClientRect();
        const left = Math.max(r.left, view.left);
        const right = Math.min(r.right, view.right);
        return right > left && arrows.some((a) => a.left < right && a.right > left && a.top < r.bottom && a.bottom > r.top);
      }).length;
    });
  await expect(prev).toHaveAttribute("aria-disabled", "true");
  expect(await overlaps(), "ปุ่มเลื่อนต้องไม่ทับอาชีพ (ต้นแถว)").toBe(0);

  // ล้อเมาส์หนึ่งขั้น = หนึ่งอาชีพเท่ากันทุกครั้งจนสุดแถว และทุกจุดที่หยุดต้องเห็นอาชีพเต็มใบ
  const row = strip.getByRole("group");
  const state = () =>
    row.evaluate((el) => {
      const view = el.getBoundingClientRect();
      const boxes = [...el.children].map((c) => c.getBoundingClientRect());
      const shown = boxes.filter((b) => b.right > view.left + 1 && b.left < view.right - 1);
      const pitch = boxes[1].left - boxes[0].left;
      return { index: el.scrollLeft / pitch, cut: shown.filter((b) => b.left < view.left - 1 || b.right > view.right + 1).length, steps: Math.round((el.scrollWidth - el.clientWidth) / pitch) };
    });
  const { steps } = await state();
  await row.hover();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.wheel(0, 100);
    await expect.poll(async () => Math.abs((await state()).index - i), { message: `หมุนครั้งที่ ${i} ต้องเลื่อนไป ${i} อาชีพ` }).toBeLessThan(0.03);
    expect((await state()).cut, `หมุนครั้งที่ ${i} ต้องไม่มีอาชีพถูกตัดครึ่ง`).toBe(0);
  }
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await row.evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
  await expect(prev).toHaveAttribute("aria-disabled", "true");
  await expect(async () => {
    if ((await next.getAttribute("aria-disabled")) !== "true") await next.click();
    await expect(next).toHaveAttribute("aria-disabled", "true", { timeout: 900 });
  }).toPass({ timeout: 12_000 });
  await expect(strip.getByRole("button", { name: "อาชีพอื่นๆ" })).toBeInViewport({ ratio: 0.95 });
  expect(await overlaps(), "ปุ่มเลื่อนต้องไม่ทับอาชีพ (ท้ายแถว)").toBe(0);
}

/** การ์ดส่วนหัว (จอคอม): ชี้แล้วใบนั้นยกขึ้น หยิบลากแล้วเปลี่ยนใบโดยไม่เปิดโพสต์ และมีปุ่มที่ทำแทนการลากได้ */
export async function expectHeroDeck(page: Page) {
  const center = page.locator('.deck-card[data-slot="1"]');
  if (!(await center.isVisible())) return;
  const shown = () => page.locator(".deck-card:not([inert])").evaluateAll((c) => c.map((x) => `${x.getAttribute("data-slot")} ${x.textContent}`).sort());
  const first = await shown();
  expect(first).toHaveLength(3);
  await center.hover();
  await expect(center).toHaveAttribute("data-picked", "");
  const box = (await center.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 3];
  const drag = async (dx: number) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + 6, { steps: 8 });
    await page.waitForTimeout(dx < 60 ? 250 : 0); // ลากนิดเดียวแล้วหยุดก่อนปล่อย ไม่นับเป็นการปัดเร็ว
    await page.mouse.up();
  };
  await drag(40);
  expect(await shown(), "ลากนิดเดียวแล้วปล่อย การ์ดต้องกลับที่เดิม").toEqual(first);
  await drag(170);
  await expect.poll(shown, "หยิบลากแล้วต้องเปลี่ยนใบ").not.toEqual(first);
  expect(new URL(page.url()).pathname, "การลากต้องไม่เปิดโพสต์").toBe("/");
  const second = await shown();
  await page.getByRole("button", { name: "ดูใบอื่น" }).click();
  await expect.poll(shown, "ปุ่มต้องเปลี่ยนใบได้เหมือนการลาก").not.toEqual(second);
}

/** พื้นหลังส่วนหัวต้องขยับ แม้เครื่องปิดแอนิเมชันไว้: จำสีของพื้นหลังภาพแรก แล้วรอให้เปลี่ยน */
export async function expectHeroMoves(page: Page) {
  if (!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl")))) return;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("section canvas").first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  /** จำนวนค่าสีที่ต่างจากภาพแรก (เทียบในหน้าเว็บ ส่งออกมาแค่ตัวเลข) */
  const changed = () =>
    page.evaluate(
      () =>
        new Promise<number>((done) =>
          requestAnimationFrame(() => {
            const small = Object.assign(document.createElement("canvas"), { width: 160, height: 50 });
            const ctx = small.getContext("2d")!;
            ctx.drawImage(document.querySelector<HTMLCanvasElement>("section canvas")!, 0, 0, 160, 50);
            const now = ctx.getImageData(0, 0, 160, 50).data;
            const w = window as Window & { heroFirst?: Uint8ClampedArray };
            const first = (w.heroFirst ??= now);
            done(now.filter((v, k) => Math.abs(v - first[k]) > 4).length);
          }),
        ),
    );
  await changed();
  await expect.poll(changed, { message: "พื้นหลังส่วนหัวหยุดนิ่ง", timeout: 6_000 }).toBeGreaterThan(20);
}

/** ปิดหน้าต่างแนะนำ "คุณทำงานอะไร" อัตโนมัติถ้าเด้งขึ้นมาระหว่างทดสอบ (ผู้ใช้ใหม่จะเห็นครั้งแรก) */
export async function autoDismissPicker(page: Page) {
  await page.addLocatorHandler(page.getByRole("heading", { name: "คุณทำงานอะไร" }), async () => {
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
