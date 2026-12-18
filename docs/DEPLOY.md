# Resumix — Production Deployment Checklist (Vercel)

> **Status:** Pre-deployment checklist only. Do **not** assume production keys exist until every item below is provisioned and verified.

---

## 1. Prerequisites & Accounts

- [ ] **Vercel** project connected to `https://github.com/AjaySRawat07/Resumex_build_your_resume` (Node.js `20+` / `24`, framework preset: Next.js).
- [ ] **Supabase** production project (PostgreSQL + private Storage bucket named `resume-uploads`).
- [ ] **Clerk** **Production** instance (separate from the local `pk_test_` / `sk_test_` dev instance).
- [ ] **Google AI Studio / Gemini API** billing-enabled key with adequate RPM/RPD quota for `gemini-3.5-flash-lite`.
- [ ] **Upstash Redis** database (recommended for shared burst limits across functions).

---

## 2. Environment Variables in Vercel

Use [the env reference](../.env.example). Set public values before building and rebuild after any change. Production startup rejects missing settings by name. If the app URL is unset, Vercel system variables supply the production domain or deployment URL. The deployment origin is also accepted for previews. On a hosted `*.vercel.app` domain an existing matching Clerk development pair can run for testing. Use live keys and a custom domain for real applicants. Strip incoming forwarding headers at the trusted ingress and set the real IP there. Allow the multipart envelope in addition to the 5 MB file limit. Verify the hosting platform accepts this size.

Clerk manages authentication cookies and credential submission. Verify cookie flags on the live HTTPS domain. The app creates no separate session cookie. Login and registration pages are limited to 30 requests per minute per IP. Scans are limited to 30 requests per minute per account and the existing daily AI quota. Without Upstash, burst limits apply per process and the daily quota uses PostgreSQL.

For Node deployments send SIGTERM to Next.js and allow at least 30 seconds for in-flight requests to drain. Both `/health` and `/api/health` probe Postgres and return 503 when unavailable.

Configure under **Project Settings → Environment Variables** (strictly scope `Production` vs `Preview`; never expose server-only keys with `NEXT_PUBLIC_`):

| Variable | Environment | Secret? | Notes |
| --- | --- | :---: | --- |
| `NEXT_PUBLIC_APP_URL` | Auto on Vercel | No | Exact canonical URL, e.g. `https://resumix.app` (no trailing slash). Drives `robots.txt`, `sitemap.xml`, JSON-LD, and OpenGraph tags. |
| `DATABASE_URL` | Production | Yes | Supabase Transaction Pooler URI (`:6543/postgres?pgbouncer=true`). |
| `DIRECT_URL` | Optional | Yes | Supabase Direct URI (`:5432/postgres`) used during build/migration commands. |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | No | `https://<project-ref>.supabase.co`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Yes | Server-only key for private `resume-uploads` bucket archiving. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production | No | Production `pk_live_...` key from Clerk Production instance. |
| `CLERK_SECRET_KEY` | Production | Yes | Production `sk_live_...` key. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Optional | No | `/login` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Optional | No | `/sign-up` |
| `GEMINI_API_KEY` | Production | Yes | Production Gemini API key. |
| `GEMINI_MODEL` | Optional | No | `gemini-3.5-flash-lite` (or newer verified Flash model). |
| `UPSTASH_REDIS_REST_URL` | Optional pair | Yes | Shared rate limiting (`src/server/ai/rateLimit.ts`). |
| `UPSTASH_REDIS_REST_TOKEN` | Optional pair | Yes | Upstash REST token. |

---

## 3. Database & Storage Provisioning (Supabase)

- [ ] Run Prisma schema sync against the production `DIRECT_URL` before traffic cutover:
  ```bash
  npx prisma migrate deploy
  # (or if bootstrapping an empty DB before creating initial migrations:)
  npx prisma db push
  ```
- [ ] Verify tables `Resume` and `AiUsageLog` (including `latencyMs` and `status` columns + indexes) exist in Supabase Table Editor.
- [ ] If enabling PDF storage, create Storage bucket `resume-uploads` and confirm **Public bucket = OFF** (private access only via server-side `SUPABASE_SERVICE_ROLE_KEY`).

---

## 4. Clerk Production Cutover & Custom Domain (Fixes Local BP `77 → 100`)

- [ ] Switch Clerk dashboard to your **Production** instance and configure allowed origins / redirect URLs (`/login`, `/sign-up`, `/auth-sync`, `/dashboard`).
- [ ] Configure a **first-party custom Frontend API subdomain** (e.g. `clerk.resumix.app`) with CNAME DNS records in Clerk → Domains.
  - *Why:* Eliminates the third-party `*.clerk.accounts.dev` cookie (`_cfuvid`) that caused Lighthouse Best Practices to score `77` on local dev, lifting production Best Practices to `100`.
- [ ] Update CSP directives in `next.config.ts` if using a custom Clerk domain (`script-src`, `connect-src`, `frame-src` already allow `'self'` and `https://*.clerk.com`; add `https://clerk.<yourdomain>` if needed and verify zero CSP console errors in Chrome DevTools).

---

## 5. Custom Domain & Build Verification on Vercel

- [ ] Attach production domain in Vercel → Domains and confirm valid HTTPS certificate (HSTS `max-age=63072000; includeSubDomains; preload` is already emitted by `next.config.ts`).
- [ ] Confirm Vercel build command runs `prisma generate && next build` (note `package.json` already defines `"postinstall": "prisma generate"`).
- [ ] Confirm GitHub Actions CI (`.github/workflows/ci.yml`) is green on the release commit before merging `upgrade/resumix-v2` into `main`.

---

## 6. Post-Deploy Smoke Checks

Run every check immediately after the first production deployment:

1. **Health & DB Ping:** `curl -i https://<domain>/api/health` → expect `HTTP 200` and `{"ok":true,"database":"connected"}`.
2. **SEO & Crawlers (Incognito / `curl`):**
   - `GET /robots.txt` → `200`, lists `Sitemap: https://<domain>/sitemap.xml` and disallows `/dashboard`, `/resume`, `/api`, `/design`.
   - `GET /sitemap.xml` → `200`, contains only the landing page.
   - `GET /opengraph-image` → `200`, `content-type: image/png`.
3. **Security Headers:** Inspect response headers on `/` and confirm `strict-transport-security`, `content-security-policy`, `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy`, and `permissions-policy` are present.
4. **Cloud sync** — Open `/templates` signed out. Sign in and confirm you return to templates. Edit a draft, export a PDF and choose Save to Cloud. Confirm the edits appear in the saved resume.
5. **AI & Quota Guard:** Run **Run AI ATS Match**, **Quantify-It**, and **Resumix Copilot** in `/resume/[id]`; confirm `AiUsageLog` records `latencyMs` & `status`, `AiUsageMeter` decrements, and DevTools Network tab never exposes `GEMINI_API_KEY`.
6. **Share privacy** — Enable a link. Verify an anonymous visitor is sent to login, a signed-in reader can view it, and disabling the link returns 404.
7. **Production Lighthouse Check:** Run Lighthouse on `https://<domain>/`, `/templates`, `/ats-checker`, and `/editor-preview` and verify Best Practices reaches `>= 95` with the first-party Clerk domain active.
