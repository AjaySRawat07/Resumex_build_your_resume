# Resumix — Production Deployment Checklist (Vercel)

> **Status:** Pre-deployment checklist only. Do **not** assume production keys exist until every item below is provisioned and verified.

---

## 1. Prerequisites & Accounts

- [ ] **Vercel** project connected to `https://github.com/AjaySRawat07/Resumex_build_your_resume` (Node.js `20+` / `24`, framework preset: Next.js).
- [ ] **Supabase** production project (PostgreSQL + private Storage bucket named `resume-uploads`).
- [ ] **Clerk** **Production** instance (separate from the local `pk_test_` / `sk_test_` dev instance).
- [ ] **Google AI Studio / Gemini API** billing-enabled key with adequate RPM/RPD quota for `gemini-3.5-flash-lite`.
- [ ] **Upstash Redis** database (mandatory in Vercel serverless deployments so guest & authenticated rate limits hold across concurrent lambdas).

---

## 2. Environment Variables in Vercel

Configure under **Project Settings → Environment Variables** (strictly scope `Production` vs `Preview`; never expose server-only keys with `NEXT_PUBLIC_`):

| Variable | Environment | Secret? | Notes |
| --- | --- | :---: | --- |
| `NEXT_PUBLIC_APP_URL` | Production | No | Exact canonical URL, e.g. `https://resumix.app` (no trailing slash). Drives `robots.txt`, `sitemap.xml`, JSON-LD, and OpenGraph tags. |
| `DATABASE_URL` | Production | Yes | Supabase Transaction Pooler URI (`:6543/postgres?pgbouncer=true`). |
| `DIRECT_URL` | Production | Yes | Supabase Direct URI (`:5432/postgres`) used during build/migration commands. |
| `NEXT_PUBLIC_SUPABASE_URL` | Production | No | `https://<project-ref>.supabase.co`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Production | Yes | Server-only key for private `resume-uploads` bucket archiving. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production | No | Production `pk_live_...` key from Clerk Production instance. |
| `CLERK_SECRET_KEY` | Production | Yes | Production `sk_live_...` key. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Production | No | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Production | No | `/sign-up` |
| `GEMINI_API_KEY` | Production | Yes | Production Gemini API key. |
| `GEMINI_MODEL` | Production | No | `gemini-3.5-flash-lite` (or newer verified Flash model). |
| `UPSTASH_REDIS_REST_URL` | Production | Yes | Required for serverless rate limiting (`src/server/ai/rateLimit.ts`). |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Yes | Upstash REST token. |

---

## 3. Database & Storage Provisioning (Supabase)

- [ ] Run Prisma schema sync against the production `DIRECT_URL` before traffic cutover:
  ```bash
  npx prisma migrate deploy
  # (or if bootstrapping an empty DB before creating initial migrations:)
  npx prisma db push
  ```
- [ ] Verify tables `Resume` and `AiUsageLog` (including `latencyMs` and `status` columns + indexes) exist in Supabase Table Editor.
- [ ] Create Storage bucket `resume-uploads` and confirm **Public bucket = OFF** (private access only via server-side `SUPABASE_SERVICE_ROLE_KEY`).

---

## 4. Clerk Production Cutover & Custom Domain (Fixes Local BP `77 → 100`)

- [ ] Switch Clerk dashboard to your **Production** instance and configure allowed origins / redirect URLs (`/sign-in`, `/sign-up`, `/auth-sync`, `/dashboard`).
- [ ] Configure a **first-party custom Frontend API subdomain** (e.g. `clerk.resumix.app`) with CNAME DNS records in Clerk → Domains.
  - *Why:* Eliminates the third-party `*.clerk.accounts.dev` cookie (`_cfuvid`) that caused Lighthouse Best Practices to score `77` on local dev, lifting production Best Practices to `100`.
- [ ] Verify CSP automatically allows your custom Clerk domain (`next.config.ts` decodes the Frontend API origin from `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` at build time and adds it to `script-src`, `connect-src`, and `frame-src`). Confirm zero CSP console errors in Chrome DevTools after deploy.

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
   - `GET /sitemap.xml` → `200`, contains `/`, `/architecture`, `/templates`, `/ats-checker`, `/onboarding`, `/pricing`.
   - `GET /opengraph-image` → `200`, `content-type: image/png`.
3. **Security Headers:** Inspect response headers on `/` and confirm `strict-transport-security`, `content-security-policy`, `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy`, and `permissions-policy` are present.
4. **Guest-to-Cloud Flow (Incognito):** Complete `/` → `/templates` → edit name in `/editor-preview` → export vector PDF (confirm selectable text) → run **ATS X-Ray** and **Fit to 1 page** (confirm `/pdf.worker.min.mjs` returns `200` with 0 CSP/console errors) → click **Save to Cloud** → sign in via Clerk modal → verify redirect to `/resume/[id]` with guest edits preserved.
5. **AI & Quota Guard:** Run **Run AI ATS Match**, **Quantify-It**, and **Resumix Copilot** in `/resume/[id]`; confirm `AiUsageLog` records `latencyMs` & `status`, `AiUsageMeter` decrements, and DevTools Network tab never exposes `GEMINI_API_KEY`.
6. **Public Share Privacy:** Toggle **Public Link Active** ON on `/dashboard` → verify `/r/[slug]` and its OpenGraph preview load in Incognito → toggle OFF → refresh Incognito and verify HTTP `404`.
7. **Production Lighthouse Check:** Run Lighthouse on `https://<domain>/`, `/templates`, `/ats-checker`, and `/editor-preview` and verify Best Practices reaches `>= 95` with the first-party Clerk domain active.
