import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy: อนุญาตเฉพาะทรัพยากรจากโดเมนตัวเอง
 * - รูป: ตัวเอง, data/blob (พรีวิวตอนอัปโหลด), Vercel Blob, รูปโปรไฟล์จาก Google/Facebook/LINE
 * - script 'unsafe-inline' จำเป็นสำหรับสคริปต์ตั้งธีมและ hydration ของ Next.js (ไม่มี 'unsafe-eval' ใน production)
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://lh3.googleusercontent.com https://*.fbcdn.net https://platform-lookaside.fbsbx.com https://profile.line-scdn.net https://obs.line-scdn.net",
  "font-src 'self' data:",
  "connect-src 'self'" + (isDev ? " ws: http://localhost:*" : ""),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com https://www.facebook.com https://access.line.me",
  "object-src 'none'",
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite"],
  // ไฟล์ที่อ่านตอนรันจริง: migration และผลทดสอบ Prompt กับ AI (ป้าย "ทดสอบกับ ...")
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*", "./scripts/ai-results/*.json"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;
