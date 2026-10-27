"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { AppProvider } from "@/lib/store";
import { ErrorReporter } from "@/components/error-reporter";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AppProvider>
        <ErrorReporter />
        {children}
      </AppProvider>
    </SessionProvider>
  );
}
