import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import { shouldMountClerkProvider } from "@/lib/clerk-config";
import { isPublicPage, loginPath } from "@/lib/access";

import { authUnavailable } from "@/server/auth-unavailable";
import { appOrigin } from "@/lib/app-origin";
import { retryAfter } from "@/server/security/request-limit";
import { logFailure } from "@/server/security/sanitize-error";

async function access(
  req: NextRequest,
  signedIn: boolean,
  userId?: string | null
) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/architecture")
    return new NextResponse(null, { status: 404 });
  const api = pathname.startsWith("/api/");
  const isGuestAllowedApi =
    pathname === "/api/health" || pathname === "/api/ai/parse-resume";
  if (api && !isGuestAllowedApi && !signedIn) {
    return NextResponse.json(
      { error: "Sign in required.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }
  if (api) {
    const origin = req.headers.get("origin");
    const allowed =
      appOrigin() || req.nextUrl.protocol + "//" + req.headers.get("host");
    const deployment = process.env.VERCEL_URL;
    if (
      origin &&
      origin !== allowed &&
      !(deployment && origin === "https://" + deployment)
    )
      return NextResponse.json(
        { error: "Origin not allowed." },
        { status: 403 }
      );
  }
  const login = /^\/(login|sign-up)(\/|$)/.test(pathname);
  const isPrefetch =
    req.headers.has("next-router-prefetch") ||
    req.headers.has("next-router-segment-prefetch") ||
    Boolean(req.headers.get("sec-purpose")?.includes("prefetch")) ||
    req.headers.get("purpose") === "prefetch";
  const isScanPost =
    pathname === "/api/ai/parse-resume" && req.method === "POST";
  if ((login && !isPrefetch) || isScanPost) {
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      "local";
    const authPage =
      login && req.method === "GET" && req.headers.get("accept")?.includes("text/html");
    try {
      const seconds = await retryAfter(
        login ? "auth:" + ip : "scan:" + (userId ?? ip)
      );
      if (seconds && authPage) return authUnavailable(seconds);
      if (seconds)
        return NextResponse.json(
          {
            code: "RATE_LIMITED",
            error: "Too many attempts. Try again shortly.",
          },
          { status: 429, headers: { "Retry-After": String(seconds) } }
        );
    } catch (error) {
      logFailure(
        "limiter",
        "LIMITER_UNAVAILABLE",
        "Request limiter unavailable",
        crypto.randomUUID(),
        error
      );
      if (authPage) return authUnavailable();
      return NextResponse.json(
        { error: "Please retry shortly." },
        { status: 503 }
      );
    }
  }
  if (
    signedIn ||
    isPublicPage(pathname) ||
    isGuestAllowedApi ||
    [
      "/health",
      "/robots.txt",
      "/sitemap.xml",
      "/opengraph-image",
      "/twitter-image",
    ].includes(pathname)
  )
    return NextResponse.next();
  return NextResponse.redirect(
    new URL(loginPath(pathname + search, req.cookies.has("__session")), req.url)
  );
}

const clerkHandler = clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  return access(req, Boolean(userId), userId);
});

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  if (shouldMountClerkProvider()) {
    return clerkHandler(req, event);
  }
  return access(req, false);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|pdf.worker.min.mjs).*)",
    "/api/:path*",
  ],
};
