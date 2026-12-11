import type { NextConfig } from "next";

/**
 * Decodes the active Clerk Frontend API origin (including custom production domains
 * like `clerk.resumix.app`) directly from `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` so
 * strict CSP never blocks Clerk Sign-In/Sign-Up on Vercel production deployments.
 */
function resolveClerkFrontendOrigin(): string | null {
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  if (!pk) return null;
  const match = /^pk_(?:test|live)_([A-Za-z0-9+/=_-]+)$/.exec(pk);
  if (!match) return null;

  try {
    const decoded = Buffer.from(match[1], "base64")
      .toString("utf8")
      .replace(/\$+$/, "")
      .trim()
      .toLowerCase();
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(decoded)) {
      return `https://${decoded}`;
    }
  } catch {
    // Ignore malformed key
  }

  return null;
}

const clerkCustomOrigin = resolveClerkFrontendOrigin();
const extraClerkOrigin = clerkCustomOrigin ? ` ${clerkCustomOrigin}` : "";

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://*.clerk.accounts.dev https://*.clerk.com${extraClerkOrigin} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' data: blob: https://*.clerk.accounts.dev https://*.clerk.com https://*.clerk.com:*${extraClerkOrigin} https://clerk-telemetry.com https://*.supabase.co https://challenges.cloudflare.com`,
  `frame-src 'self' https://challenges.cloudflare.com https://*.clerk.accounts.dev https://*.clerk.com${extraClerkOrigin}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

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
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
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

export default nextConfig;
