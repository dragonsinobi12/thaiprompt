import { describe, expect, it } from "vitest";
import { DEMO_POSTS } from "../lib/demo/data";
import { INSTALL_STEPS } from "../lib/skill-steps";
import { autoFill, suggestDetails } from "../lib/suggest-details";
import { SEED_POSTS } from "../scripts/seed-data";

const s = (title: string, body = "", link?: string) => suggestDetails({ title, body, link });

describe("เลือกหมวดหมู่ อาชีพ และ AI ให้ก่อนจากข้อความ (หน้าสร้างโพสต์)", () => {
  it("โพสต์ตัวอย่างบนเว็บ 43 โพสต์: หมวดตรงอย่างน้อย 85% และอาชีพตรงอย่างน้อย 1 อาชีพ 80%", () => {
    const n = SEED_POSTS.length;
    const got = SEED_POSTS.map((p) => ({ p, r: s(p.title, p.body, p.link ?? undefined) }));
    expect(got.filter(({ p, r }) => r.category === p.category).length / n).toBeGreaterThanOrEqual(0.85);
    expect(got.filter(({ p, r }) => r.professions.some((x) => p.professions.includes(x))).length / n).toBeGreaterThanOrEqual(0.8);
  });

  it("โพสต์จำลอง 18 โพสต์: หมวดและอาชีพตรงอย่างน้อย 80%", () => {
    const got = DEMO_POSTS.map((p) => ({ p, r: s(p.title, p.body) }));
    expect(got.filter(({ p, r }) => r.category === p.category).length / got.length).toBeGreaterThanOrEqual(0.8);
    expect(got.filter(({ p, r }) => r.professions.some((x) => p.professions.includes(x))).length / got.length).toBeGreaterThanOrEqual(0.8);
  });

  it("AI ที่เลือกให้ต้องไม่ผิดเลย — ไม่แน่ใจให้เว้นไว้", () => {
    const wrong = [...SEED_POSTS, ...DEMO_POSTS].filter((p) => {
      const r = s(p.title, p.body, ("link" in p && p.link) || undefined);
      return r.aiTag !== null && r.aiTag !== p.aiTag;
    });
    expect(wrong.map((p) => p.title)).toEqual([]);
  });

  it("รู้ AI จากลิงก์ทางการของสกิล แต่ไม่เดาจากลิงก์อื่น", () => {
    expect(s("ทำสไลด์", "", "https://github.com/anthropics/skills/tree/main/skills/pptx").aiTag).toBe("Claude");
    expect(s("ทำสไลด์", "", "https://help.openai.com/en/articles/1").aiTag).toBe("ChatGPT");
    expect(s("ทำสไลด์", "", "https://geminicli.com/docs/cli/skills/").aiTag).toBe("Gemini");
    expect(s("ทำสไลด์", "", "https://github.com/someone/skills").aiTag).toBeNull();
    expect(s("ทำสไลด์", "", "https://claude.com.example.net/x").aiTag).toBeNull();
    expect(s("ทำสไลด์", "", "ไม่ใช่ลิงก์").aiTag).toBeNull();
  });

  it("เอ่ยชื่อ AI ตัวเดียวถึงจะเลือกให้ ถ้าเอ่ยหลายตัวให้ผู้เขียนเลือกเอง", () => {
    expect(s("ใช้กับ Gemini ช่วยสรุปอีเมล").aiTag).toBe("Gemini");
    expect(s("ใช้ได้ทั้ง ChatGPT และ Claude").aiTag).toBeNull();
  });

  it("คำไทยที่สะกดซ้อนกันไม่ทำให้เลือกผิด", () => {
    expect(s("คำแนะนำสุขภาพ รูปแบบสุภาพ").category).not.toBe("รูปภาพ");
    expect(s("ออกแบบสอบถามงานวิจัย").professions).not.toContain("student");
    expect(s("แปลงไฟล์ในแปลกที่").professions).not.toContain("writer");
  });

  it("ข้อความว่างหรือไม่มีคำบ่งบอก → ไม่เลือกอะไรให้", () => {
    expect(s("")).toEqual({ category: null, professions: [], aiTag: null });
    expect(s("สวัสดี", "ทดลองพิมพ์อะไรสักอย่าง")).toEqual({ category: null, professions: [], aiTag: null });
  });

  it("เลือกอาชีพให้ไม่เกิน 2 อาชีพ และผลซ้ำเดิมทุกครั้ง", () => {
    for (const p of SEED_POSTS) {
      const r = s(p.title, p.body);
      expect(r.professions.length).toBeLessThanOrEqual(2);
      expect(s(p.title, p.body)).toEqual(r);
    }
  });
});

describe("เติมช่องที่เหลือให้บนหน้าสร้างโพสต์", () => {
  const blank = { type: "prompt", title: "", body: "", link: "", category: "", professions: [] as string[], aiTag: "", steps: [] as string[] };
  const nobody = { profession: null, ai: "" };
  const skill = { ...blank, type: "extension", title: "Skill ทำสไลด์", body: "ช่วยให้ Claude ทำสไลด์เป็นไฟล์ .pptx เหมาะกับครูที่ทำสื่อการสอน", link: "https://github.com/anthropics/skills/tree/main/skills/pptx" };

  it("วางข้อความแล้วได้หมวดหมู่กับอาชีพทันที ไม่ต้องเลือกเอง", () => {
    const r = autoFill({ ...blank, title: "ข้อความติดต่อลูกค้า", body: "คุณคือแอดมินร้าน ช่วยเขียนข้อความถึงลูกค้า" }, {}, nobody);
    expect(r.category).not.toBe("");
    expect(r.professions.length).toBeGreaterThan(0);
    expect(r.aiTag).toBe("");
  });

  it("ช่องที่ผู้เขียนเลือกเองแล้วไม่ถูกเปลี่ยน", () => {
    const mine = { ...skill, category: "การศึกษา", professions: ["teacher"], aiTag: "Gemini", steps: ["ขั้นตอนของฉัน"] };
    expect(autoFill(mine, { category: true, professions: true, aiTag: true, steps: true }, nobody)).toEqual(mine);
  });

  it("Skill บน GitHub ได้วิธีติดตั้งตาม AI ที่เลือก และเปลี่ยนตามเมื่อเปลี่ยน AI", () => {
    expect(autoFill(skill, {}, nobody).steps).toEqual(INSTALL_STEPS.Claude);
    expect(autoFill({ ...skill, aiTag: "ChatGPT" }, { aiTag: true }, nobody).steps).toEqual(INSTALL_STEPS.ChatGPT);
    expect(autoFill({ ...skill, aiTag: "Grok" }, { aiTag: true }, nobody).steps).toEqual([]);
  });

  it("ลิงก์ที่ไม่ใช่ GitHub ไม่เติมวิธีติดตั้งให้เอง เพราะขั้นตอนอาจต่างกัน", () => {
    for (const link of ["https://claude.ai/plugins", "https://example.com/github.com/x", "http://github.com/x", ""]) expect(autoFill({ ...skill, link }, {}, nobody).steps, link).toEqual([]);
  });

  it("โพสต์ Prompt ไม่ถูกเติมวิธีติดตั้ง และใช้ AI กับอาชีพล่าสุดเมื่อข้อความไม่บอก", () => {
    const r = autoFill({ ...blank, title: "ทดสอบ", body: "ทดสอบ" }, {}, { profession: "office", ai: "Gemini" });
    expect([r.steps, r.aiTag, r.professions]).toEqual([[], "Gemini", ["office"]]);
    expect(autoFill(blank, {}, { profession: "office", ai: "" }).professions).toEqual([]);
  });
});
