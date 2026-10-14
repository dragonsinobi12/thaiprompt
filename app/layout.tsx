import type { Metadata, Viewport } from "next";
import { Anuphan, IBM_Plex_Mono, Inter_Tight } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { BottomNav } from "@/components/sidebar";
import { AuthGate } from "@/components/auth-gate";
import { ComposeDialog } from "@/components/compose-dialog";
import { Toaster } from "@/components/toaster";

const anuphan = Anuphan({ subsets: ["thai", "latin"], variable: "--font-anuphan", display: "swap" });
const interTight = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ThaiPrompt — คลัง Prompt ภาษาไทย", template: "%s · ThaiPrompt" },
  description: "คลังแบ่งปันและเรียนรู้การเขียน Prompt สำหรับปัญญาประดิษฐ์เชิงสร้างสรรค์ ที่รองรับภาษาไทยเป็นหลัก",
  openGraph: { title: "ThaiPrompt", description: "คลัง Prompt ภาษาไทยที่ชุมชนช่วยคัดกรอง", locale: "th_TH", type: "website" },
};
export const viewport: Viewport = { themeColor: "#050505", colorScheme: "dark light" };

// กันหน้าจอกะพริบ: ตั้งธีมก่อน hydrate (ค่าเริ่มต้น = มืด)
const themeScript = `try{var t=localStorage.getItem("tp-theme");if(t!=="light")document.documentElement.classList.add("dark")}catch(e){document.documentElement.classList.add("dark")}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" suppressHydrationWarning className={`${anuphan.variable} ${interTight.variable} ${plexMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>
          <Navbar />
          {children}
          <BottomNav />
          <AuthGate />
          <ComposeDialog />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
