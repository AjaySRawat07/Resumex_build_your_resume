import "server-only";
import { isPublishableKey } from "@clerk/shared/keys";

// The layout, sign-in pages and proxy must agree about whether Clerk is active.
// Local development can render public pages before a key pair is configured.
export function shouldMountClerkProvider(): boolean {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  const secret = process.env.CLERK_SECRET_KEY?.trim();
  if (!key || !secret || !isPublishableKey(key)) return false;
  return key.startsWith("pk_test_")
    ? /^sk_test_.+$/.test(secret)
    : key.startsWith("pk_live_") && /^sk_live_.+$/.test(secret);
}
