/** @jest-environment node */
import {
  consumeGuestReviewAllowance,
  GUEST_FREE_REVIEW_LIMIT,
  peekGuestReviewAllowance,
  resetLocalGuestReviewLimits,
} from "@/server/security/guest-scan-limit";

function makeRequest(
  opts: {
    ip?: string;
    ua?: string;
    cookie?: string;
    url?: string;
  } = {}
) {
  const headers = new Headers();
  if (opts.ip) headers.set("x-forwarded-for", opts.ip);
  if (opts.ua) headers.set("user-agent", opts.ua);
  if (opts.cookie) headers.set("cookie", opts.cookie);
  return new Request(opts.url ?? "http://localhost:3000/api/ai/parse-resume", {
    method: "POST",
    headers,
  });
}

function cookieHeaderFromSetCookies(setCookies: readonly string[]): string {
  return setCookies.map((c) => c.split(";")[0]).join("; ");
}

describe("guest-scan-limit", () => {
  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetLocalGuestReviewLimits();
  });

  it("allows 2 free reviews without login and blocks the 3rd attempt", async () => {
    const initial = await peekGuestReviewAllowance(
      makeRequest({ ip: "203.0.113.10", ua: "BrowserA" })
    );
    expect(initial.allowed).toBe(true);
    expect(initial.limit).toBe(GUEST_FREE_REVIEW_LIMIT);
    expect(initial.used).toBe(0);
    expect(initial.remaining).toBe(2);

    const first = await consumeGuestReviewAllowance(
      makeRequest({ ip: "203.0.113.10", ua: "BrowserA" })
    );
    expect(first.allowed).toBe(true);
    expect(first.used).toBe(1);
    expect(first.remaining).toBe(1);
    const cookie1 = cookieHeaderFromSetCookies(first.setCookies);

    const second = await consumeGuestReviewAllowance(
      makeRequest({ ip: "203.0.113.10", ua: "BrowserA", cookie: cookie1 })
    );
    expect(second.allowed).toBe(true);
    expect(second.used).toBe(2);
    expect(second.remaining).toBe(0);
    const cookie2 = cookieHeaderFromSetCookies(second.setCookies);

    const third = await consumeGuestReviewAllowance(
      makeRequest({ ip: "203.0.113.10", ua: "BrowserA", cookie: cookie2 })
    );
    expect(third.allowed).toBe(false);
    expect(third.used).toBe(2);
    expect(third.remaining).toBe(0);
  });

  it("blocks incognito / cleared-cookie retries from the same client fingerprint", async () => {
    const req1 = makeRequest({ ip: "198.51.100.7", ua: "Chrome/130" });
    const req2 = makeRequest({ ip: "198.51.100.7", ua: "Chrome/130" });
    const req3 = makeRequest({ ip: "198.51.100.7", ua: "Chrome/130" });

    expect((await consumeGuestReviewAllowance(req1)).allowed).toBe(true);
    expect((await consumeGuestReviewAllowance(req2)).allowed).toBe(true);
    expect((await consumeGuestReviewAllowance(req3)).allowed).toBe(false);

    // Distinct client gets its own 2 free reviews
    const otherClient = makeRequest({ ip: "198.51.100.8", ua: "Firefox/131" });
    expect((await consumeGuestReviewAllowance(otherClient)).allowed).toBe(true);
  });

  it("blocks cookie-preserving retries even if client IP changes", async () => {
    const first = await consumeGuestReviewAllowance(
      makeRequest({ ip: "192.0.2.1", ua: "Safari" })
    );
    const cookie1 = cookieHeaderFromSetCookies(first.setCookies);

    const second = await consumeGuestReviewAllowance(
      makeRequest({ ip: "192.0.2.2", ua: "Safari", cookie: cookie1 })
    );
    expect(second.allowed).toBe(true);
    const cookie2 = cookieHeaderFromSetCookies(second.setCookies);

    const third = await consumeGuestReviewAllowance(
      makeRequest({ ip: "192.0.2.3", ua: "Safari", cookie: cookie2 })
    );
    expect(third.allowed).toBe(false);
  });
});

test("simultaneous requests reserve only the remaining guest slots", async () => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  resetLocalGuestReviewLimits();
  const results = await Promise.all(
    Array.from({ length: 6 }, () =>
      consumeGuestReviewAllowance(makeRequest({ ip: "192.0.2.66" }))
    )
  );
  expect(results.filter((r) => r.allowed)).toHaveLength(2);
  expect(
    (await peekGuestReviewAllowance(makeRequest({ ip: "192.0.2.66" }))).used
  ).toBe(2);
});
