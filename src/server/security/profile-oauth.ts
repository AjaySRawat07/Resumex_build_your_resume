import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const STATE_TTL_MS = 10 * 60 * 1000;

interface PendingOAuthRecord {
  userId: string;
  canonicalProfileUrl: string;
  expiresAt: number;
  used: boolean;
}

const globalOAuthState = globalThis as typeof globalThis & {
  resumixProfileOAuthStates?: Map<string, PendingOAuthRecord>;
};

const stateStore =
  globalOAuthState.resumixProfileOAuthStates ??
  new Map<string, PendingOAuthRecord>();
if (!globalOAuthState.resumixProfileOAuthStates) {
  globalOAuthState.resumixProfileOAuthStates = stateStore;
}

/**
 * LinkedIn account matching requires approved LinkedIn Profile Details API
 * production access (new Lite-tier applications are currently closed).
 * Keep behind an explicit server-side capability flag.
 */
export function isLinkedInAccountConnectorEnabled(): boolean {
  return (
    process.env.LINKEDIN_CONNECTOR_ENABLED === "true" &&
    Boolean(process.env.LINKEDIN_CLIENT_ID?.trim()) &&
    Boolean(process.env.LINKEDIN_CLIENT_SECRET?.trim())
  );
}

function signingSecret(): string {
  return (
    process.env.LINKEDIN_CLIENT_SECRET?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim() ||
    "resumix-ephemeral-oauth-state"
  );
}

function signStateNonce(nonce: string, userId: string): string {
  return createHmac("sha256", signingSecret())
    .update(`${nonce}:${userId}`)
    .digest("base64url");
}

/**
 * Issues a short-lived, single-use OAuth state bound to the current Resumix
 * Clerk session and canonical LinkedIn URL.
 */
export function issueLinkedInOAuthState(params: {
  userId: string;
  canonicalProfileUrl: string;
  now?: number;
}): string {
  const now = params.now ?? Date.now();
  // Prune expired records
  for (const [key, rec] of stateStore.entries()) {
    if (rec.expiresAt <= now || rec.used) stateStore.delete(key);
  }
  const nonce = randomBytes(24).toString("base64url");
  const sig = signStateNonce(nonce, params.userId);
  const state = `${nonce}.${sig}`;
  stateStore.set(state, {
    userId: params.userId,
    canonicalProfileUrl: params.canonicalProfileUrl,
    expiresAt: now + STATE_TTL_MS,
    used: false,
  });
  return state;
}

/**
 * Consumes a single-use OAuth state, verifying HMAC signature, active session
 * userId, expiration, and replay protection.
 */
export function consumeLinkedInOAuthState(params: {
  state: string;
  userId: string;
  now?: number;
}):
  | { ok: true; canonicalProfileUrl: string }
  | { ok: false; reason: "invalid" | "expired" | "replayed" | "user_mismatch" } {
  const now = params.now ?? Date.now();
  const [nonce, sig] = params.state.split(".");
  if (!nonce || !sig) return { ok: false, reason: "invalid" };

  const record = stateStore.get(params.state);
  if (!record) return { ok: false, reason: "invalid" };
  if (record.used) return { ok: false, reason: "replayed" };
  if (record.expiresAt <= now) {
    stateStore.delete(params.state);
    return { ok: false, reason: "expired" };
  }
  if (record.userId !== params.userId) {
    return { ok: false, reason: "user_mismatch" };
  }

  const expected = Buffer.from(signStateNonce(nonce, params.userId));
  const provided = Buffer.from(sig);
  if (
    expected.length !== provided.length ||
    !timingSafeEqual(expected, provided)
  ) {
    return { ok: false, reason: "invalid" };
  }

  record.used = true;
  return { ok: true, canonicalProfileUrl: record.canonicalProfileUrl };
}

/**
 * Compares the canonical URL returned by an authorised LinkedIn API response
 * against the canonical URL entered by the user. Never trusts AI or handle-only
 * claims to produce an account_matched status.
 */
export function compareAuthorisedLinkedInUrl(
  enteredCanonicalUrl: string,
  apiProfileUrl: string | null | undefined
): "account_matched" | "mismatch" | "unavailable" {
  if (!apiProfileUrl?.trim()) return "unavailable";
  try {
    const a = new URL(enteredCanonicalUrl);
    const b = new URL(apiProfileUrl.trim());
    if (b.protocol !== "https:") return "unavailable";
    const normPath = (u: URL) =>
      u.pathname.replace(/\/+$/, "").toLowerCase();
    return normPath(a) === normPath(b) &&
      b.hostname.toLowerCase().endsWith("linkedin.com")
      ? "account_matched"
      : "mismatch";
  } catch {
    return "unavailable";
  }
}

export function resetLinkedInOAuthStatesForTest() {
  stateStore.clear();
}
