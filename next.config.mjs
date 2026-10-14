/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  images: {
    // รูปจำลองจาก Unsplash — เปลี่ยนเป็นรูปจริงภายหลังได้ที่ lib/images.ts
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};
export default nextConfig;
