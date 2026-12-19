import "server-only";

import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { Redis } from "@upstash/redis";

export const GUEST_FREE_REVIEW_LIMIT = 2;

const DEVICE_COOKIE = "resumix_guest_device";
const COUNT_COOKIE = "resumix_guest_reviews";
const DEVICE_TTL_SECONDS = 60 * 60 * 24 * 365; // 1 year
const COUNTER_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const NETWORK_TTL_SECONDS = 60 * 60 * 24; // 24 hours (guards incognito retries without permanently locking shared NATs)

export interface GuestReviewAllowance {
  allowed: boolean;
  limit: number;
  used: number;
  remaining: number;
  setCookies: string[];
}

interface CounterEntry {
  count: number;
  expiresAt: number;
}

const globalGuestLimitState = globalThis as unknown as {
  resumixGuestDeviceCounts?: Map<string, CounterEntry>;
  resumixGuestNetworkCounts?: Map<string, CounterEntry>;
  resumixGuestRedis?: Redis | null;
};

const deviceCounts =
  globalGuestLimitState.resumixGuestDeviceCounts ??
  new Map<string, CounterEntry>();
if (!globalGuestLimitState.resumixGuestDeviceCounts) {
  globalGuestLimitState.resumixGuestDeviceCounts = deviceCounts;
}

const networkCounts =
  globalGuestLimitState.resumixGuestNetworkCounts ??
  new Map<string, CounterEntry>();
if (!globalGuestLimitState.resumixGuestNetworkCounts) {
  globalGuestLimitState.resumixGuestNetworkCounts = networkCounts;
}

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  if (!globalGuestLimitState.resumixGuestRedis) {
    globalGuestLimitState.resumixGuestRedis = new Redis({ url, token });
  }
  return globalGuestLimitState.resumixGuestRedis;
}

function signingSecret(): string {
  return (
    process.env.GUEST_LIMIT_SECRET?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    "resumix-local-guest-limit-salt"
  );
}

function signValue(payload: string): string {
  const mac = createHmac("sha256", signingSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${mac}`;
}

function verifyValue(signed: string | undefined): string | null {
  if (!signed) return null;
  const dot = signed.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = signed.slice(0, dot);
  const sig = signed.slice(dot + 1);
  const expected = createHmac("sha256", signingSecret())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  return timingSafeEqual(sigBuf, expBuf) ? payload : null;
}

function parseCookies(header: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!header) return map;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        map.set(key, decodeURIComponent(val));
      } catch {
        map.set(key, val);
      }
    }
  }
  return map;
}

function isSecureContext(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0]?.trim() === "https";
  return request.url.startsWith("https://") || process.env.VERCEL === "1";
}

function serializeCookie(
  name: string,
  value: string,
  maxAgeSeconds: number,
  secure: boolean
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

function extractClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "local";
}

/**
 * Computes a generic, privacy-preserving client network + browser fingerprint.
 * Web browsers cannot expose hardware MAC addresses over HTTP, so we pair a
 * signed HttpOnly device cookie with a hashed IP + client-header key.
 */
function buildNetworkFingerprint(request: Request): string {
  const ip = extractClientIp(request);
  const ua = (request.headers.get("user-agent") ?? "").trim().slice(0, 200);
  const lang = (request.headers.get("accept-language") ?? "")
    .trim()
    .slice(0, 64);
  return createHash("sha256")
    .update(`${ip}|${ua}|${lang}`)
    .digest("hex")
    .slice(0, 32);
}

function readLocalCount(store: Map<string, CounterEntry>, key: string): number {
  const now = Date.now();
  if (store.size > 2000) {
    for (const [k, entry] of store) {
      if (entry.expiresAt <= now) store.delete(k);
    }
  }
  const entry = store.get(key);
  if (!entry || entry.expiresAt <= now) {
    store.delete(key);
    return 0;
  }
  return entry.count;
}

function incrementLocalCount(
  store: Map<string, CounterEntry>,
  key: string,
  ttlSeconds: number
): number {
  const current = readLocalCount(store, key);
  const next = current + 1;
  store.set(key, { count: next, expiresAt: Date.now() + ttlSeconds * 1000 });
  return next;
}

function parseIdentity(request: Request): {
  deviceId: string;
  hasDeviceCookie: boolean;
  cookieCount: number;
  netKey: string;
} {
  const cookies = parseCookies(request.headers.get("cookie"));
  const verifiedDevice = verifyValue(cookies.get(DEVICE_COOKIE));
  const deviceId = verifiedDevice || randomUUID();
  let cookieCount = 0;

  const verifiedCount = verifyValue(cookies.get(COUNT_COOKIE));
  if (verifiedCount) {
    const [storedId, rawCount] = verifiedCount.split(":");
    const parsed = Number.parseInt(rawCount ?? "", 10);
    if (
      Number.isFinite(parsed) &&
      parsed >= 0 &&
      (!verifiedDevice || storedId === verifiedDevice)
    ) {
      cookieCount = parsed;
    }
  }

  return {
    deviceId,
    hasDeviceCookie: Boolean(verifiedDevice),
    cookieCount,
    netKey: buildNetworkFingerprint(request),
  };
}

async function readStoreCounts(
  deviceId: string,
  netKey: string
): Promise<{ deviceCount: number; networkCount: number }> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const [d, n] = await Promise.all([
        redis.get<number>(`resumix:guest-free:dev:${deviceId}`),
        redis.get<number>(`resumix:guest-free:net:${netKey}`),
      ]);
      return {
        deviceCount: Number(d) || 0,
        networkCount: Number(n) || 0,
      };
    } catch {
      // Fallback transparently to local counter store if Redis is unreachable
    }
  }
  return {
    deviceCount: readLocalCount(deviceCounts, deviceId),
    networkCount: readLocalCount(networkCounts, netKey),
  };
}

// Read and reserve both counters in a single Redis operation. A rejected
// request must neither spend an attempt nor extend either expiry.
const reserveReview = `
  local used = math.max(tonumber(ARGV[1]), tonumber(redis.call("GET", KEYS[1]) or 0), tonumber(redis.call("GET", KEYS[2]) or 0))
  if used >= tonumber(ARGV[2]) then return {0,used} end
  for i=1,2 do
    if redis.call("INCR", KEYS[i]) == 1 then redis.call("EXPIRE", KEYS[i], ARGV[2+i]) end
  end
  return {1,used+1}
`;

async function reserve(deviceId: string, netKey: string, cookieCount: number) {
  const redis = getRedisClient();
  if (redis) {
    // A network error may come after Redis committed. Do not reserve twice.
    const [ok, used] = await redis.eval<number[], [number, number]>(
      reserveReview,
      [
        `resumix:guest-free:dev:${deviceId}`,
        `resumix:guest-free:net:${netKey}`,
      ],
      [
        cookieCount,
        GUEST_FREE_REVIEW_LIMIT,
        COUNTER_TTL_SECONDS,
        NETWORK_TTL_SECONDS,
      ]
    );
    return { allowed: ok === 1, used };
  }
  // No await between these reads and writes in a single process.
  const used = Math.max(
    cookieCount,
    readLocalCount(deviceCounts, deviceId),
    readLocalCount(networkCounts, netKey)
  );
  if (used >= GUEST_FREE_REVIEW_LIMIT) return { allowed: false, used };
  incrementLocalCount(deviceCounts, deviceId, COUNTER_TTL_SECONDS);
  incrementLocalCount(networkCounts, netKey, NETWORK_TTL_SECONDS);
  return { allowed: true, used: used + 1 };
}

/**
 * Checks how many free guest resume reviews remain without consuming an attempt.
 */
export async function peekGuestReviewAllowance(
  request: Request
): Promise<GuestReviewAllowance> {
  const { deviceId, hasDeviceCookie, cookieCount, netKey } =
    parseIdentity(request);
  const { deviceCount, networkCount } = await readStoreCounts(deviceId, netKey);
  const used = Math.max(cookieCount, deviceCount, networkCount);
  const remaining = Math.max(0, GUEST_FREE_REVIEW_LIMIT - used);

  const secure = isSecureContext(request);
  const setCookies: string[] = [];
  if (!hasDeviceCookie) {
    setCookies.push(
      serializeCookie(
        DEVICE_COOKIE,
        signValue(deviceId),
        DEVICE_TTL_SECONDS,
        secure
      )
    );
  }

  return {
    allowed: used < GUEST_FREE_REVIEW_LIMIT,
    limit: GUEST_FREE_REVIEW_LIMIT,
    used,
    remaining,
    setCookies,
  };
}

/**
 * Atomically checks and consumes 1 free guest resume review attempt.
 */
export async function consumeGuestReviewAllowance(
  request: Request
): Promise<GuestReviewAllowance> {
  const secure = isSecureContext(request);
  const { deviceId, cookieCount, netKey } = parseIdentity(request);
  const { allowed, used } = await reserve(deviceId, netKey, cookieCount);
  return {
    allowed,
    limit: GUEST_FREE_REVIEW_LIMIT,
    used,
    remaining: Math.max(0, GUEST_FREE_REVIEW_LIMIT - used),
    setCookies: !allowed
      ? []
      : [
          serializeCookie(
            DEVICE_COOKIE,
            signValue(deviceId),
            DEVICE_TTL_SECONDS,
            secure
          ),
          serializeCookie(
            COUNT_COOKIE,
            signValue(`${deviceId}:${used}`),
            COUNTER_TTL_SECONDS,
            secure
          ),
        ],
  };
}

/**
 * Test helper to clear in-memory guest counters between isolated test runs.
 */
export function resetLocalGuestReviewLimits(): void {
  deviceCounts.clear();
  networkCounts.clear();
}
