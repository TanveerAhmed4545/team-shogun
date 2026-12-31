"use client";

import * as React from "react";
import { ThemeProvider } from "next-themes";
import { usePathname } from "next/navigation";

interface Props {
  children: React.ReactNode;
}

export default function ThemeProviderWrapper({ children }: Props) {
  const pathname = usePathname();
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem forcedTheme={pathname === "/" ? "dark" : undefined} disableTransitionOnChange>
      {children}
    </ThemeProvider>
  );
}
