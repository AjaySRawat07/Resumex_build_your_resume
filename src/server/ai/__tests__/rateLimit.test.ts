/**
 * @jest-environment node
 */

const mockCount = jest.fn();

jest.mock("@/server/db/prisma", () => ({
  prisma: {
    aiUsageLog: {
      count: (...args: unknown[]) => mockCount(...args),
    },
  },
}));

import {
  enforceAuthenticatedAiQuota,
  enforceGuestScanRateLimit,
  extractClientIp,
  GUEST_HOURLY_SCAN_LIMIT,
  USER_DAILY_AI_LIMIT,
} from "@/server/ai/rateLimit";

describe("rateLimit helpers", () => {
  const originalUpstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const originalUpstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterAll(() => {
    if (originalUpstashUrl) process.env.UPSTASH_REDIS_REST_URL = originalUpstashUrl;
    if (originalUpstashToken)
      process.env.UPSTASH_REDIS_REST_TOKEN = originalUpstashToken;
  });

  it("extracts first IP from x-forwarded-for, falls back to x-real-ip, then anonymous-guest", () => {
    const forwardedReq = new Request("https://resumix.app/api/ai/parse-resume", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    expect(extractClientIp(forwardedReq)).toBe("203.0.113.10");

    const realIpReq = new Request("https://resumix.app/api/ai/parse-resume", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(extractClientIp(realIpReq)).toBe("198.51.100.7");

    const anonymousReq = new Request("https://resumix.app/api/ai/parse-resume");
    expect(extractClientIp(anonymousReq)).toBe("anonymous-guest");
  });

  it("enforces the guest hourly sliding window cap per IP", async () => {
    const uniqueIp = `192.0.2.${Math.floor(Math.random() * 200) + 1}`;
    const makeReq = () =>
      new Request("https://resumix.app/api/ai/parse-resume", {
        headers: { "x-forwarded-for": uniqueIp },
      });

    for (let i = 0; i < GUEST_HOURLY_SCAN_LIMIT; i += 1) {
      const res = await enforceGuestScanRateLimit(makeReq());
      expect(res.allowed).toBe(true);
      expect(res.retryAfterSeconds).toBe(0);
    }

    const blocked = await enforceGuestScanRateLimit(makeReq());
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("enforces the authenticated daily quota using Prisma AiUsageLog fallback", async () => {
    mockCount.mockResolvedValueOnce(USER_DAILY_AI_LIMIT - 1);
    const allowed = await enforceAuthenticatedAiQuota("user_test_1");
    expect(allowed).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(mockCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: "user_test_1" }),
      })
    );

    mockCount.mockResolvedValueOnce(USER_DAILY_AI_LIMIT);
    const blocked = await enforceAuthenticatedAiQuota("user_test_1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
