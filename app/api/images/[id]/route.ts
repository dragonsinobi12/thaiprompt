import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { uploads } from "@/lib/db/schema";

/** เสิร์ฟรูปที่เก็บในฐานข้อมูล (กรณีไม่ได้ใช้ Vercel Blob) — cache ยาวเพราะ id ไม่ซ้ำและไฟล์ไม่เปลี่ยน */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{8,24}$/.test(id)) return new Response("not found", { status: 404 });
  const db = await getDb();
  const [u] = await db.select({ data: uploads.data, mime: uploads.mime }).from(uploads).where(eq(uploads.id, id)).limit(1);
  if (!u?.data) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(u.data), {
    headers: {
      "Content-Type": u.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
