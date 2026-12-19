/** @jest-environment node */
import { validateProductionEnv } from "../../env";
import { retryAfter } from "../request-limit";

test("startup names invalid variables without values", () => {
  const env = {
    NODE_ENV: "production",
    DATABASE_URL: "invalid-value",
    NEXT_PUBLIC_SUPABASE_URL: "https://storage.example",
  } as const;
  expect(() => validateProductionEnv(env)).toThrow(
    /DATABASE_URL.*CLERK_SECRET_KEY.*GEMINI_API_KEY.*SUPABASE_SERVICE_ROLE_KEY/
  );
  expect(() => validateProductionEnv(env)).not.toThrow(/invalid-value/);
});

test("burst limits isolate authentication and scan buckets", async () => {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  try {
    for (let i = 0; i < 30; i++) expect(await retryAfter("auth:test")).toBe(0);
    expect(await retryAfter("auth:test")).toBeGreaterThan(0);
    expect(await retryAfter("scan:test")).toBe(0);
  } finally {
    if (url) process.env.UPSTASH_REDIS_REST_URL = url;
  }
});

describe("Vercel startup", () => {
  const env = {
    NODE_ENV: "production",
    VERCEL_PROJECT_PRODUCTION_URL: "fixture.vercel.app",
    DATABASE_URL: "postgresql://localhost/fixture",
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
      "pk_test_" +
      Buffer.from("fixture.clerk.accounts.dev$").toString("base64"),
    CLERK_SECRET_KEY: "sk_test_fixture",
    NEXT_PUBLIC_CLERK_SIGN_IN_URL: "/sign-in",
    NEXT_PUBLIC_CLERK_SIGN_UP_URL: "/sign-up",
    GEMINI_API_KEY: "fixture",
  } as const;

  test("supports existing Vercel settings, the legacy login path and Prisma quota fallback", () => {
    expect(() => validateProductionEnv(env)).not.toThrow();
  });

  test("warns when production still uses a Clerk development instance", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    try {
      validateProductionEnv({ ...env, VERCEL_ENV: "production" });
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("Clerk development keys")
      );
      expect(warn.mock.calls[0][0]).not.toContain(env.CLERK_SECRET_KEY);
    } finally {
      warn.mockRestore();
    }
  });

  test("rejects incomplete Redis configuration and mismatched Clerk environments", () => {
    expect(() =>
      validateProductionEnv({
        ...env,
        UPSTASH_REDIS_REST_URL: "https://redis.example",
      })
    ).toThrow(/UPSTASH_REDIS_REST_TOKEN/);
    expect(() =>
      validateProductionEnv({ ...env, CLERK_SECRET_KEY: "sk_live_fixture" })
    ).toThrow(/CLERK_SECRET_KEY/);
    expect(() =>
      validateProductionEnv({
        ...env,
        NEXT_PUBLIC_APP_URL: "https://example.com",
      })
    ).toThrow(/NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY/);
  });
});
