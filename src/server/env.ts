import { z } from "zod";
import { isPublishableKey } from "@clerk/shared/keys";

const required = z
  .string()
  .trim()
  .min(1)
  .refine((s) => !/^(replace|your_|<)/i.test(s));
const origin = z
  .url({ protocol: /^https$/ })
  .refine((s) => new URL(s).origin === s);
const postgres = z.url({ protocol: /^postgres(ql)?$/ });
const production = z.object({
  NEXT_PUBLIC_APP_URL: origin,
  DATABASE_URL: postgres,
  DIRECT_URL: postgres.optional(),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: required.refine(
    (s) => s.startsWith("pk_live_") && isPublishableKey(s)
  ),
  CLERK_SECRET_KEY: required.refine((s) => s.startsWith("sk_live_")),
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: z.literal("/login").optional(),
  NEXT_PUBLIC_CLERK_SIGN_UP_URL: z.literal("/sign-up").optional(),
  GEMINI_API_KEY: required,
  GEMINI_MODEL: required.optional(),
  UPSTASH_REDIS_REST_URL: origin,
  UPSTASH_REDIS_REST_TOKEN: required,
  NEXT_PUBLIC_SUPABASE_URL: origin.optional(),
  SUPABASE_SERVICE_ROLE_KEY: required.optional(),
});

export function validateProductionEnv(env: NodeJS.ProcessEnv) {
  const result = production.safeParse(
    Object.fromEntries(Object.entries(env).filter(([, v]) => v?.trim()))
  );
  const invalid = new Set(result.error?.issues.map((i) => String(i.path[0])));
  if (
    Boolean(env.NEXT_PUBLIC_SUPABASE_URL?.trim()) !==
    Boolean(env.SUPABASE_SERVICE_ROLE_KEY?.trim())
  ) {
    invalid.add(
      env.NEXT_PUBLIC_SUPABASE_URL?.trim()
        ? "SUPABASE_SERVICE_ROLE_KEY"
        : "NEXT_PUBLIC_SUPABASE_URL"
    );
  }
  if (invalid.size)
    throw new Error(
      "Missing or invalid production variables — " + [...invalid].join(", ")
    );
}
