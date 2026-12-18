// Vercel supplies hostnames without a scheme. Never derive the canonical URL
// from an incoming request's Host header.
export function appOrigin(env: NodeJS.ProcessEnv = process.env) {
  const configured = env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const host = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}
