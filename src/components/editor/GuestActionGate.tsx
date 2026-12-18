"use client";

import { cloneElement, type ReactElement } from "react";
import { useRouter } from "next/navigation";

// The local editor now requires sign-in. Sync the draft before cloud actions.
export function GuestActionGate({ children }: { children: ReactElement<{ onClick?: () => void }> }) {
  const router = useRouter();
  return cloneElement(children, { onClick: () => router.push("/auth-sync") });
}
