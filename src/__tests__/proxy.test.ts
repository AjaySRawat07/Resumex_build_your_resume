/**
 * @jest-environment node
 */
import { NextRequest, type NextFetchEvent } from "next/server";

jest.mock("@clerk/nextjs/server", () => ({
  clerkMiddleware: () => jest.fn(),
  createRouteMatcher: (patterns: string[]) => {
    const regexes = patterns.map((p) => new RegExp(`^${p}$`));
    return (req: NextRequest) =>
      regexes.some((re) => re.test(req.nextUrl.pathname));
  },
}));

import proxy from "@/proxy";

describe("src/proxy.ts fallback behavior when Clerk keys are absent (CI mode)", () => {
  const originalPubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const originalSecretKey = process.env.CLERK_SECRET_KEY;
  const fakeEvent = {} as NextFetchEvent;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    delete process.env.CLERK_SECRET_KEY;
  });

  afterAll(() => {
    if (originalPubKey !== undefined) {
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = originalPubKey;
    }
    if (originalSecretKey !== undefined) {
      process.env.CLERK_SECRET_KEY = originalSecretKey;
    }
  });

  it("allows public API routes like /api/ai/parse-resume and /api/ai/usage without redirecting", async () => {
    const parseReq = new NextRequest("http://localhost:3012/api/ai/parse-resume", {
      method: "POST",
    });
    const parseRes = await proxy(parseReq, fakeEvent);
    expect(parseRes?.status).toBe(200);
    expect(parseRes?.headers.get("location")).toBeNull();

    const usageReq = new NextRequest("http://localhost:3012/api/ai/usage");
    const usageRes = await proxy(usageReq, fakeEvent);
    expect(usageRes?.status).toBe(200);
    expect(usageRes?.headers.get("location")).toBeNull();
  });

  it("allows public SEO and growth routes (/robots.txt, /sitemap.xml, /opengraph-image, /architecture)", async () => {
    for (const path of [
      "/robots.txt",
      "/sitemap.xml",
      "/opengraph-image",
      "/architecture",
    ]) {
      const res = await proxy(new NextRequest(`http://localhost:3012${path}`), fakeEvent);
      expect(res?.status).toBe(200);
      expect(res?.headers.get("location")).toBeNull();
    }
  });

  it("redirects protected page routes (/dashboard) to /sign-in", async () => {
    const req = new NextRequest("http://localhost:3012/dashboard");
    const res = await proxy(req, fakeEvent);
    expect(res?.status).toBe(307);
    expect(res?.headers.get("location")).toBe(
      "http://localhost:3012/sign-in?redirect_url=%2Fdashboard"
    );
  });

  it("returns 401 JSON for protected API routes (/api/ai/stream, /api/ai/copilot) instead of redirecting", async () => {
    for (const path of ["/api/ai/stream", "/api/ai/copilot"]) {
      const req = new NextRequest(`http://localhost:3012${path}`, {
        method: "POST",
      });
      const res = await proxy(req, fakeEvent);
      expect(res?.status).toBe(401);
      const body = (await res?.json()) as { error?: string };
      expect(body.error).toMatch(/authentication required/i);
    }
  });
});
