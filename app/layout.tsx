import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { BottomNav } from "@/components/bottom-nav";
import { AuthGate } from "@/components/auth-gate";
import { ProfessionPicker } from "@/components/profession-picker";
import { Footer } from "@/components/footer";
import { Toaster } from "@/components/toaster";


export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")),
  title: { default: "ThaiPrompt — แหล่งเรียนรู้และรวม Prompt สำหรับคนไทย", template: "%s · ThaiPrompt" },
  description: "ค้นหา Prompt ภาษาไทยตามอาชีพ ฝึกเขียนเองทีละโจทย์พร้อมตัวช่วยแนะนำ และดูผลทดสอบกับ AI จริง",
  openGraph: { title: "ThaiPrompt", description: "แหล่งเรียนรู้และรวม Prompt สำหรับคนไทย", locale: "th_TH", type: "website" },
};
export const viewport: Viewport = {
  themeColor: "#101312",
  colorScheme: "dark light",
};

// กันหน้าจอกะพริบ: ตั้งธีมก่อน hydrate — ค่าเริ่มต้นคือโทนมืด ถ้าผู้ใช้เคยเลือก "light" / "dark" / "system" ไว้จะใช้ค่านั้น
const themeScript = `(function(){var d=document.documentElement,t="dark";try{t=localStorage.getItem("tp-theme")||"dark"}catch(e){}var m=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;d.classList.toggle("dark",t==="dark"||(t==="system"&&m));d.dataset.theme=t})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className="dark" data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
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
