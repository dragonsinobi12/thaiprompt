import { api, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { clearDemo, demoStatus, seedDemo } from "@/lib/server/demo";
import { limitOrThrow } from "@/lib/server/ratelimit";

/** ข้อมูลทดสอบ: GET = สถานะ, POST = สร้างใหม่ทั้งชุด, DELETE = ลบทั้งหมด (เฉพาะผู้ดูแล) */
export const GET = api(async () => {
  await requireAdmin();
  return json(await demoStatus());
});

export const POST = api(async (req) => {
  const admin = await requireAdmin();
  await limitOrThrow(`demo:${admin.id}`, 10, 3600);
  // รูปอยู่ใน public/ ของ deployment นี้ → เช็กด้วย HEAD (function บน Vercel อ่านโฟลเดอร์ public ตรง ๆ ไม่ได้)
  const imageFor = async (id: string) => {
    for (const ext of ["webp", "png", "jpg", "jpeg"]) {
      const path = `/images/posts/${id}.${ext}`;
      try {
        const r = await fetch(new URL(path, req.nextUrl.origin), { method: "HEAD", cache: "no-store" });
        if (r.ok) return path;
      } catch {}
    }
    return null;
  };
  const stats = await seedDemo(imageFor);
  return json({ ok: true, stats, status: await demoStatus() });
});

export const DELETE = api(async () => {
  await requireAdmin();
  const r = await clearDemo();
  return json({ ok: true, ...r, status: await demoStatus() });
});
