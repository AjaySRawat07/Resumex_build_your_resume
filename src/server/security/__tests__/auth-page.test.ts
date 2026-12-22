/** @jest-environment node */
import { NextRequest, type NextFetchEvent } from "next/server";
import proxy from "@/proxy";
import { retryAfter } from "@/server/security/request-limit";

jest.mock("@clerk/nextjs/server", () => ({ clerkMiddleware: jest.fn() }));
jest.mock("@/lib/clerk-config", () => ({ shouldMountClerkProvider: () => false }));
jest.mock("@/server/security/request-limit", () => ({ retryAfter: jest.fn() }));
jest.mock("@/server/security/sanitize-error", () => ({ logFailure: jest.fn() }));

async function request(accept: string) {
  const req = new NextRequest("http://localhost/login?redirect_url=%2Fdashboard", {
    headers: { accept },
  });
  return (await proxy(req, {} as NextFetchEvent)) as Response;
}

test("sign-in limits retain retry timing and offer a guest action to browsers", async () => {
  jest.mocked(retryAfter).mockResolvedValue(12);
  const response = await request("text/html");
  expect(response.status).toBe(429);
  expect(response.headers.get("Retry-After")).toBe("12");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.text()).toContain('href="/ats-checker"');
  const json = await request("application/json");
  expect(json.status).toBe(429);
  expect(await json.json()).toMatchObject({ code: "RATE_LIMITED" });
});

test("a service failure shows recovery actions without exposing internal errors", async () => {
  jest.mocked(retryAfter).mockRejectedValueOnce(new Error("internal details"));
  const response = await request("text/html");
  expect(response.status).toBe(503);
  const body = await response.text();
  expect(body).toContain("Try again");
  expect(body).not.toContain("internal details");
});
