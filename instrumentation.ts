import type { Instrumentation } from "next";

/**
 * จับข้อผิดพลาดฝั่งเซิร์ฟเวอร์ที่ไม่ได้ผ่าน api() เช่น หน้าเว็บ (Server Components) เรนเดอร์ล้มเหลว
 * แล้วส่งเข้าระบบ error monitoring (lib/server/monitor.ts)
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // redirect() / notFound() ของ Next.js ไม่ใช่ข้อผิดพลาดจริง
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  if (digest && /^NEXT_(REDIRECT|NOT_FOUND|HTTP_ERROR_FALLBACK)/.test(digest)) return;
  const { reportError } = await import("./lib/server/monitor");
  await reportError(err, {
    source: context.routeType === "route" ? "api" : "render",
    path: request.path,
    method: request.method,
    extra: digest ? `digest ${digest}` : null,
  });
};
