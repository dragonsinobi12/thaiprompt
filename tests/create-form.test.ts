import { existsSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardImage, isTextResult } from "../lib/post-image";
import { INSTALL_STEPS } from "../lib/skill-steps";
import { postInput } from "../lib/validation";
import { SEED_POSTS } from "../scripts/seed-data";

const skill = {
  type: "extension" as const,
  title: "Skill ทำสไลด์",
  body: "ช่วยให้ AI ทำสไลด์ที่เปิดแก้ต่อได้",
  category: "งาน/เอกสาร",
  aiTag: "Claude",
  professions: ["office"],
  link: "https://github.com/anthropics/skills",
  steps: ["เปิดหน้า Skills"],
  difficulty: 1,
};

describe("ฟอร์มสร้างโพสต์", () => {
  it("สกิลเสริม AI: ข้อดีและข้อจำกัดไม่บังคับ แต่ยังจำกัดไม่เกิน 3 ข้อ", () => {
    const r = postInput.safeParse(skill);
    expect(r.success && r.data.type === "extension" && [r.data.pros, r.data.cons]).toEqual([[], []]);
    expect(postInput.safeParse({ ...skill, pros: ["1", "2", "3", "4"] }).success).toBe(false);
  });

  it("สกิลเสริม AI: ยังต้องมีลิงก์ https และวิธีติดตั้ง", () => {
    expect(postInput.safeParse({ ...skill, link: "http://example.com" }).success).toBe(false);
    expect(postInput.safeParse({ ...skill, steps: [] }).success).toBe(false);
  });

  it("ขั้นตอนติดตั้งที่เติมให้ผ่านกติกาของระบบทุกข้อ", () => {
    for (const [aiTag, steps] of Object.entries(INSTALL_STEPS)) expect(postInput.safeParse({ ...skill, aiTag, steps }).success, aiTag).toBe(true);
  });

  it("ชื่อเมนูในขั้นตอนที่เติมให้ ตรงกับโพสต์ทางการที่ตรวจกับคู่มือแล้ว", () => {
    const seed = (id: string) => SEED_POSTS.find((p) => p.id === id)!.steps!.join(" ");
    const menus: [string, string, string[]][] = [
      ["Claude", "k5", ["Code execution and file creation", "Settings > Capabilities", "claude.ai/plugins", "Add > Upload plugin", ".zip"]],
      ["ChatGPT", "k6", ["Plugins", "Skills", "Add", "Upload from your computer"]],
      ["Gemini", "k7", ["gemini skills install", "/skills list", "SKILL.md"]],
    ];
    for (const [ai, id, names] of menus)
      for (const m of names) {
        expect(INSTALL_STEPS[ai].join(" "), `${ai}: ${m}`).toContain(m);
        expect(seed(id), `${id}: ${m}`).toContain(m);
      }
  });
});

describe("รูปบนการ์ด", () => {
  const dir = "public/images/posts";
  const files = readdirSync(dir).filter((f) => /\.(png|webp|jpe?g)$/.test(f));

  it("รูปผลลัพธ์ทุกไฟล์มีรูปย่อ (ถ้าเพิ่มรูปใหม่ให้รัน npm run images:card)", () => {
    const missing = files.filter((f) => !existsSync(`public${cardImage(`/images/posts/${f}`)}`));
    expect(missing).toEqual([]);
  });

  it("รูปย่อแต่ละไฟล์ไม่เกิน 90 KB และรวมแล้วเบากว่ารูปเต็มเกินครึ่ง", () => {
    const card = files.map((f) => statSync(`public${cardImage(`/images/posts/${f}`)}`).size);
    expect(Math.max(...card)).toBeLessThan(90 * 1024);
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    expect(sum(card)).toBeLessThan(sum(files.map((f) => statSync(`${dir}/${f}`).size)) / 2);
  });

  it("รูปที่ผู้ใช้อัปโหลดใช้ไฟล์เดิม", () => {
    for (const u of ["/api/images/abc", "https://x.public.blob.vercel-storage.com/a.webp"]) expect(cardImage(u)).toBe(u);
    expect(isTextResult("/images/posts/p8.png")).toBe(true);
    expect(isTextResult("/images/posts/p3.webp")).toBe(false);
  });
});
