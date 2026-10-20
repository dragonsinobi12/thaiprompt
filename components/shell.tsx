"use client";

import type { ReactNode } from "react";
import { Sidebar } from "@/components/sidebar";

/** โครงหน้ามาตรฐาน: แถบเมนูซ้าย + เนื้อหา */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1180px] gap-6 px-4 pb-28 pt-6 md:grid-cols-[auto_minmax(0,1fr)] md:pb-16">
      <Sidebar />
      <main id="main" className="min-w-0 animate-fade-up">{children}</main>
    </div>
  );
}
