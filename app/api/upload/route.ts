import { api, bad, json } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { limitOrThrow } from "@/lib/server/ratelimit";
import { MAX_UPLOAD_BYTES, saveUpload } from "@/lib/server/storage";

/** อัปโหลดรูปผลลัพธ์ (ส่งไบต์ของรูปตรง ๆ ใน body — หน้าเว็บย่อรูปก่อนส่งแล้ว) */
export const POST = api(async (req) => {
  const user = await requireUser();
  await limitOrThrow(`upload:${user.id}`, 20, 3600, "อัปโหลดรูปได้ไม่เกิน 20 รูปต่อชั่วโมง");
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_UPLOAD_BYTES) throw bad("รูปใหญ่เกิน 2.5 MB");
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length) throw bad("ไม่พบไฟล์รูป");
  const r = await saveUpload(user.id, buf);
  return json({ id: r.id, url: r.url, review: r.moderation?.decision === "review" }, { status: 201 });
});
