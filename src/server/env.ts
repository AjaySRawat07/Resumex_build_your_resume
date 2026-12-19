import { appOrigin } from "../lib/app-origin";
import { z } from "zod";
import { isPublishableKey } from "@clerk/shared/keys";

const required = z
  .string()
  .trim()
  .min(1)
  .refine((s) => !/^(replace|your_|<)/i.test(s));
const origin = z.url({ protocol: /^https$/ }).refine((s) => {
  const url = URL.parse(s);
  return url && (s === url.origin || s === url.origin + "/");
});
const postgres = z.url({ protocol: /^postgres(ql)?$/ });
const production = z.object({
  NEXT_PUBLIC_APP_URL: origin,
  DATABASE_URL: postgres,
  DIRECT_URL: postgres.optional(),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: required.refine(isPublishableKey),
  CLERK_SECRET_KEY: required.regex(/^sk_(live|test)_.+$/),
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: z.enum(["/login", "/sign-in"]).optional(),
  NEXT_PUBLIC_CLERK_SIGN_UP_URL: z.literal("/sign-up").optional(),
  GEMINI_API_KEY: required,
  GEMINI_MODEL: required.optional(),
  UPSTASH_REDIS_REST_URL: origin.optional(),
  UPSTASH_REDIS_REST_TOKEN: required.optional(),
  NEXT_PUBLIC_SUPABASE_URL: origin.optional(),
  SUPABASE_SERVICE_ROLE_KEY: required.optional(),
});

export function validateProductionEnv(env: NodeJS.ProcessEnv) {
  const url = appOrigin(env);
  const result = production.safeParse({
    ...Object.fromEntries(Object.entries(env).filter(([, v]) => v?.trim())),
    NEXT_PUBLIC_APP_URL: url,
  });
  const invalid = new Set(result.error?.issues.map((i) => String(i.path[0])));
  const testInstance =
    env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_");
  if (testInstance && !URL.parse(url ?? "")?.hostname.endsWith(".vercel.app")) {
    invalid.add("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY");
  }
  if (testInstance !== env.CLERK_SECRET_KEY?.startsWith("sk_test_")) {
    invalid.add("CLERK_SECRET_KEY");
  }
  for (const [endpoint, key] of [
    ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"],
    ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
  ]) {
    if (Boolean(env[endpoint]?.trim()) !== Boolean(env[key]?.trim())) {
      invalid.add(env[endpoint]?.trim() ? key : endpoint);
    }
  }
  if (env.VERCEL_ENV === "production" && testInstance) {
    console.warn(
      "Clerk development keys detected on a production deployment. Configure the live key pair and rebuild before launch."
    );
  }
  if (invalid.size)
    throw new Error(
      "Missing or invalid production variables — " + [...invalid].join(", ")
    );
}
