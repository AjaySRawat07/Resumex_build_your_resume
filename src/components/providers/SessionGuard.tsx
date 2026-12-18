"use client";

import { useAuth } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { clearDraft, isPublicPage, redirectExpiredSession } from "@/lib/access";

export function SessionGuard({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  const gated = !isPublicPage(path);
  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    clearDraft();
    if (gated) redirectExpiredSession(path + location.search);
  }, [path, gated, isLoaded, isSignedIn]);
  if (gated && (!isLoaded || !isSignedIn))
    return <p role="status">Checking session…</p>;
  return children;
}
