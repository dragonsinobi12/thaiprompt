import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { BottomNav } from "@/components/sidebar";
import { AuthGate } from "@/components/auth-gate";
import { ProfessionPicker } from "@/components/profession-picker";
import { Footer } from "@/components/footer";
import { Toaster } from "@/components/toaster";


export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")),
  title: { default: "ThaiPrompt — เรียนรู้และแบ่งปันการเขียน Prompt ภาษาไทย", template: "%s · ThaiPrompt" },
  description: "ฝึกเขียน Prompt ภาษาไทยพร้อมตัวตรวจองค์ประกอบ และค้นหา Prompt ตามอาชีพที่มีผลทดสอบกับ AI จริงให้ดู",
  openGraph: { title: "ThaiPrompt", description: "เรียนรู้และแบ่งปันการเขียน Prompt ภาษาไทย", locale: "th_TH", type: "website" },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#050505" },
    { media: "(prefers-color-scheme: light)", color: "#f4f8f6" },
  ],
  colorScheme: "light dark",
};

// กันหน้าจอกะพริบ: ตั้งธีมก่อน hydrate — "system" (ค่าเริ่มต้น) ตามการตั้งค่าเครื่อง, หรือ "light" / "dark" ที่ผู้ใช้เลือก
const themeScript = `(function(){var d=document.documentElement,t="system";try{t=localStorage.getItem("tp-theme")||"system"}catch(e){}var m=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;d.classList.toggle("dark",t==="dark"||(t==="system"&&m));d.dataset.theme=t})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/anuphan-thai-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>
          <Navbar />
          {children}
          <Footer />
          <BottomNav />
          <AuthGate />
          <ProfessionPicker />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
