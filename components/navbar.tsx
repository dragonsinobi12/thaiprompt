"use client";

import Link from "next/link";
import { PenLine } from "lucide-react";
import { Logo } from "@/components/logo";
import { SearchBox } from "@/components/search-box";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";

export function Navbar() {
  const { openCompose, clearSearch } = useApp();
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/70 backdrop-blur-xl">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        ข้ามไปเนื้อหาหลัก
      </a>
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
        <Link href="/" onClick={clearSearch} aria-label="ThaiPrompt — หน้าแรก" className="shrink-0">
          <Logo />
        </Link>
        <div className="order-3 w-full md:order-none md:w-auto md:flex-1">
          <div className="flex">
            <SearchBox />
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <Button size="sm" onClick={openCompose} className="hidden sm:inline-flex">
            <PenLine className="h-4 w-4" /> สร้างโพสต์
          </Button>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
