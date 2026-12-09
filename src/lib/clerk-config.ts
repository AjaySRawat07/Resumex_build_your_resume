import { isPublishableKey } from "@clerk/shared/keys";

/**
 * Clerk Keyless Mode runs automatically during `next dev` when keys are unset.
 * During production builds (`next build`) before keys are added to `.env.local`,
 * this helper lets the shell render safely without throwing MissingPublishableKeyError.
 */
export function hasValidClerkPublishableKey(): boolean {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  return Boolean(key && isPublishableKey(key));
}

export function shouldMountClerkProvider(): boolean {
  if (hasValidClerkPublishableKey()) {
    return true;
  }
  return process.env.NODE_ENV === "development";
}
