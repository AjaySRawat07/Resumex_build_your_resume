import { PHASE_PRODUCTION_SERVER } from "next/constants";
import { validateProductionEnv } from "./src/server/env";
import type { NextConfig } from "next";

import { parsePublishableKey } from "@clerk/shared/keys";

const clerkHost = parsePublishableKey(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
)?.frontendApi;
const clerkOrigin =
  clerkHost && /^[a-z0-9.-]+$/i.test(clerkHost) ? "https://" + clerkHost : "";
const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://*.clerk.accounts.dev https://*.clerk.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob: https://*.clerk.accounts.dev https://*.clerk.com https://*.clerk.com:* https://clerk-telemetry.com https://*.supabase.co https://challenges.cloudflare.com",
  "frame-src 'self' https://challenges.cloudflare.com https://*.clerk.accounts.dev https://*.clerk.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
]
  .map((rule) =>
    /^(script|frame|connect)-src/.test(rule) && clerkOrigin
      ? rule + " " + clerkOrigin
      : rule
  )
  .join("; ");

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: cspDirectives,
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: "/sign-in/:path*",
        destination: "/login/:path*",
        permanent: false,
      },
    ];
  },
  serverExternalPackages: ["pdfjs-dist"],
  outputFileTracingIncludes: {
    "/api/ai/parse-resume": [
      "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
      "./node_modules/pdfjs-dist/standard_fonts/**/*",
      "./node_modules/pdfjs-dist/cmaps/**/*",
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default function config(phase: string) {
  if (phase === PHASE_PRODUCTION_SERVER) validateProductionEnv(process.env);
  return nextConfig;
}
