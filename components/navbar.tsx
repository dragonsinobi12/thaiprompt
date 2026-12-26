"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PenLine } from "lucide-react";
import { Logo } from "@/components/logo";
import { SearchBox } from "@/components/search-box";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

const item = "whitespace-nowrap rounded-full px-3 py-2 text-[14.5px] font-medium transition-colors";

/** เมนูหลักบนจอกว้าง (จอเล็กกว่านี้ใช้แถบเมนูล่าง) */
function MainMenu() {
  const { openPicker } = useApp();
  const pathname = usePathname();
  const link = (href: string, label: string, className?: string) => (
    <Link href={href} aria-current={pathname === href ? "page" : undefined} className={cn(item, pathname === href ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground", className)}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="เมนูหลัก" className="hidden items-center lg:flex">
      {link("/practice", "โหมดฝึกซ้อม")}
      {link("/trending", "มาแรง")}
      <button type="button" onClick={openPicker} className={cn(item, "text-muted-foreground hover:text-foreground")}>ตามอาชีพ</button>
      {link("/rewards", "รางวัล & อันดับ", "hidden xl:block")}
    </nav>
  );
}

export function Navbar() {
  const { openCompose, goHome } = useApp();
  const creating = usePathname() === "/create";
  return (
    <header style={{ viewTransitionName: "site-header" }} className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        ข้ามไปเนื้อหาหลัก
      </a>
      <div className="mx-auto flex max-w-[1180px] 2xl:max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
        <Link href="/" onClick={goHome} aria-label="ThaiPrompt — หน้าแรก" className="shrink-0">
          <Logo />
        </Link>
        <MainMenu />
        {/* หน้าสร้างโพสต์บนมือถือไม่มีแถวค้นหา เพื่อให้ช่องเขียนอยู่ในจอแรก */}
        <div className={cn("order-3 w-full md:order-none md:flex md:w-auto md:flex-1", creating && "hidden")}>
          <SearchBox />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          {!creating && (
            <Button size="sm" onClick={openCompose} className="hidden h-9 sm:inline-flex">
              <PenLine className="h-4 w-4" /> สร้างโพสต์
            </Button>
          )}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
