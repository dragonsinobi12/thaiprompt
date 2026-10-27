import { NextRequest } from "next/server";
import { json } from "@/lib/server/http";
import { safeEqual } from "@/lib/server/crypto";
import { runMaintenance } from "@/lib/server/maintenance";
import { reportError } from "@/lib/server/monitor";

export const dynamic = "force-dynamic";

/**
 * Vercel Cron เรียกวันละครั้ง (ตั้งใน vercel.json) พร้อม header Authorization: Bearer <CRON_SECRET>
 * ต้องตั้ง CRON_SECRET ใน Vercel → Settings → Environment Variables ก่อน ไม่เช่นนั้นจะตอบ 401 ทุกครั้ง
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || secret.length < 16 || !safeEqual(auth, `Bearer ${secret}`)) {
    return json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const r = await runMaintenance();
    console.log("[cron] maintenance", JSON.stringify(r));
    return json({ ok: true, ...r });
  } catch (e) {
    await reportError(e, { source: "cron", path: "/api/cron/maintenance", method: "GET" });
    return json({ ok: false }, { status: 500 });
  }
}
