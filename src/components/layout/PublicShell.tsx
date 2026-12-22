"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isPublicPage } from "@/lib/access";
import { PublicSessionProvider } from "./PublicSession";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isFullScreenStudio =
    pathname?.startsWith("/onboarding") ||
    pathname?.startsWith("/editor-preview") ||
    pathname?.startsWith("/r/");

  if (isFullScreenStudio) {
    return <div className="min-h-screen">{children}</div>;
  }

  return (
    <PublicSessionProvider key={pathname} gated={!isPublicPage(pathname)}>
      <div className="studio flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </PublicSessionProvider>
  );
}
