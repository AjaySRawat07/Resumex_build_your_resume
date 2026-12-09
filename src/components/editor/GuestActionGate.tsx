"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import { useClerkMounted } from "@/components/providers/AppProviders";

interface GuestActionGateProps {
  children: ReactElement;
}

/**
 * Wraps guest-mode gated CTAs in Clerk's embedded modal Sign-In flow
 * redirecting to `/auth-sync` so the local draft syncs to Supabase immediately.
 */
export function GuestActionGate({ children }: GuestActionGateProps) {
  const clerkMounted = useClerkMounted();

  if (!clerkMounted) {
    return <Link href="/sign-in">{children}</Link>;
  }

  return (
    <SignInButton
      mode="modal"
      forceRedirectUrl="/auth-sync"
      signUpForceRedirectUrl="/auth-sync"
    >
      {children}
    </SignInButton>
  );
}
