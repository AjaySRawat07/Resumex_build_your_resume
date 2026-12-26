# ATS scan verification

## Failure diagnosis

The original `POST /api/ai/parse-resume` handled multipart decoding, file reads, Clerk authentication, quota lookup, Gemini initialization and generation, response JSON parsing, Zod validation, resume conversion and scoring in one outer catch. Any thrown exception there returned the same 500 PDF message. Explicit file type, size and signature failures returned 400. An empty Gemini response returned 422. There was no local PDF extraction, dedicated timeout, or JD validator. The route trimmed the JD and silently truncated it at 8,000 characters. The text-input UI sent a field the handler ignored.

Without Clerk configuration the original proxy returned 307 to sign-in for all eight multipart requests. Following that redirect sent the POST to a page, producing an invalid Server Actions request. To isolate the handler, authentication and quota were stubbed and Gemini was made to time out. Both selectable PDFs reached the provider and reproduced the exact 500 message. The supplied screenshot has no server trace and the original resume was unavailable. Its specific exception is unknown.

## Reproduction matrix

The original handler column uses the simulated timeout. The final column uses Chromium's request client against an isolated Next.js build with test sessions, a database double, genuine PDF.js extraction and no provider key. Each final result passed. The short posting here is a valid short JD. A separate ten-character JD returns 422.

| Input | Original handler | Final HTTP result |
| --- | --- | --- |
| Text PDF and short posting | 500 | 200 with score |
| Same PDF and LinkedIn posting | 500 | 200 with score |
| Image-only PDF | 500 | 422 PDF_NO_TEXT |
| Two-column PDF | 500 | 200 with score |
| Password-protected PDF | 500 | 422 PDF_ENCRYPTED |
| Over 5 MB | 400 | 413 PDF_TOO_LARGE |
| Renamed non-PDF | 400 | 400 PDF_CORRUPT |
| Pasted resume and LinkedIn posting | 400 | 200 with score |

One live provider call with synthetic resume text returned HTTP 503. The handler returned 200, a deterministic score and AI_UNAVAILABLE. The unit suite also checks a valid hybrid response, malformed JSON, empty output, invalid schema, timeout and quota denial. No real applicant PDF was sent.

## API and deployment changes

- Submit exactly one multipart field named `file` or `resumeText` and optionally `jobDescription`. The text limits are 50,000 characters each, minimum 40 for pasted resumes and 20 for a nonblank JD. Empty JD preserves general scoring. The server checks MIME, signature, size, a 50-page safety limit and 200 extracted characters. Simple two-column pages use a central gutter heuristic. OCR is omitted.
- Successful hybrid responses still include `atsReport` and `parsedResume`. On AI failure the response includes `atsReport`, `code`, `warning` and `requestId`. Editor import stays disabled until structured parsing succeeds. Rules-based formatting estimates rely on headings and line breaks. No database migration is required.
- Error logs include a stage, safe message, request ID and code with an exception category or upstream HTTP status when available. Arbitrary provider messages can contain private input and are excluded.
- The seven AI routes require a session (with two free guest scans allowed on `/api/ai/parse-resume` only; `/api/ai/profile-snapshot`, `/api/ai/profile-job`, `/api/ai/profile-review`, `/api/ai/stream`, `/api/ai/copilot`, and `/api/ai/usage` always require sign-in). The two health paths remain public. Clerk handles registration and password recovery. Legal dialogs remain on the landing page. Shared links require authenticated readers.
- `POST /api/ai/profile-snapshot` validates single multipart PNG/JPEG/WebP screenshots (≤ 3 MB, decoded pixel caps, magic bytes), reserves one quota allowance per bounded 5-image batch, enforces server-bound `sourceId` and `imageKind`, never persists images or logs filenames, and sends screenshots only to Gemini with explicit user consent.
- `POST /api/ai/profile-job` extracts up to 12 job criteria with verified contiguous quotes from the posting and falls back to local extraction when offline.
- `POST /api/ai/profile-review` validates platform-specific LinkedIn and Naukri payloads, rejects URL-only submissions, enforces per-field and total size caps, checks saved resume ownership server-side, resolves exact contiguous source quotes for **View source**, logs operational metadata only (never raw profile text), and falls back to rule-based scoring and tips on provider failure.
- See [deployment](DEPLOY.md) and [environment settings](../.env.example). Production needs a configured or Vercel-provided origin, Clerk key pair, PostgreSQL URL and Gemini key. Upstash is optional as a pair. Optional settings cover the direct migration URL, model, Clerk paths and paired Supabase storage credentials.

## Verification

| Check | Baseline | Final |
| --- | --- | --- |
| Dependencies | npm install passed | npm ci passed |
| ESLint, TypeScript, Next production build | Passed | Passed |
| Jest | 85 passed | 100 passed |
| Playwright | 9 passed, 1 failed | 29 passed |
| npm audit | 3 high, 18 moderate | 0 |

The pre-existing failing test posted a spoofed PDF through the unauthenticated proxy. Browser tests now authenticate in a disposable copy and separately assert 401 for each anonymous API call. Production code has no test login switch. The browser suite checks 50,000 unbroken characters at 360px and 1280px, the supplied posting, formatting variants, an empty posting, a 23,386-character posting, and the image-only fallback.

## Manual staging smoke test

1. On HTTPS, open the checker signed out. Sign in through Clerk and confirm the original URL returns. Verify registration, password recovery, cookie attributes and expiration. Confirm a signed-out API call returns 401 and cached draft data is cleared.
2. Check both health URLs for 200 with PostgreSQL connected. Verify the configured origin and Upstash limits using a staging account.
3. Scan a selectable PDF and the LinkedIn posting. Check the score and open the structured result in the editor. Repeat with pasted text, then with an image-only PDF and the paste fallback.
4. On mobile, paste a long posting. Confirm internal scrolling, an unchanged page height, and a readable counter. Verify the removed `/architecture` page returns 404.
5. Signed in, open `/profile-review` from the navigation bar. Confirm the fresh link-first intake shows no score or sample content; test valid and invalid profile links (local check, zero AI quota), screenshot upload/confirmation and conflict handling, optional job requirements extraction and coverage ratio, **Try a sample**, independent LinkedIn and Naukri drafts, **Apply**, **Undo**, **Change target job**, **Copy section** (including manual fallback), signed-out redirect to `/login`, and 401/403 enforcement on `/api/ai/profile-snapshot`, `/api/ai/profile-job`, and `/api/ai/profile-review`.
6. In staging, simulate provider downtime. Confirm a score and warning still appear and logs contain no input. Send SIGTERM during a request and verify the host drains it before exit.
