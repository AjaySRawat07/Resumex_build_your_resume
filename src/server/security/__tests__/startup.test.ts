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
