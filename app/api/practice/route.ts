import { z } from "zod";
import { api, bad, json, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { recordEthics, recordPractice } from "@/lib/server/community";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { ETHICS, PRACTICE_TASKS } from "@/lib/data";
import { evaluateRubric } from "@/lib/practice";

const body = z.union([
  z.object({ kind: z.literal("task"), taskId: z.string().max(10), answer: z.string().min(1).max(4000) }),
  z.object({ kind: z.literal("ethics"), index: z.number().int().min(0).max(50), choice: z.number().int().min(0).max(10) }),
]);

/** คะแนนคำนวณที่เซิร์ฟเวอร์จากข้อความจริง ไม่เชื่อคะแนนที่หน้าเว็บส่งมา */
export const POST = api(async (req) => {
  const user = await requireUser();
  await limitOrThrow(`practice:${user.id}`, 60, 600);
  const b = body.parse(await readJson(req));
  if (b.kind === "task") {
    const task = PRACTICE_TASKS.find((t) => t.id === b.taskId);
    if (!task) throw bad("ไม่พบโจทย์");
    const score = evaluateRubric(b.answer, task.rubric).filter((r) => r.pass).length;
    return json({ score, total: task.rubric.length, ...(await recordPractice(user, task.id, score)) });
  }
  const q = ETHICS[b.index];
  if (!q) throw bad("ไม่พบแบบฝึก");
  return json(await recordEthics(user, b.index, !!q.opts[b.choice]?.ok));
});
