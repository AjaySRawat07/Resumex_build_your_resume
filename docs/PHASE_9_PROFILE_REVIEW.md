# Phase 9 · Review a profile for a target job

**Design and implementation plan · 26 December 2026.** The existing review page works with sample profiles and text. This revision proposes starting with a profile link and using screenshots to complete the review. See the [AI prompts and examples](PHASE_9_AI_PROMPTS.md).

**Profile link + target job → Check source → Confirm snapshot → See rating and job gaps → Approve edits**

A snapshot means a screenshot of the user's own LinkedIn or Naukri profile. Never ask for a government ID, login credentials, session cookies or a selfie.

## What the user sees

1. **Your profile.** LinkedIn is selected. Paste a profile URL first, then enter the target role. **Add job description** and **Use saved resume** are optional. One primary button, **Check profile link**. Keep **Upload screenshots instead**, **Enter text manually** and **Try a sample** secondary.
2. **Check your snapshot.** Show what the link check established and what is still needed. Import only permitted, consented fields. Offer **Add screenshots** for the profile header, About, Experience or Projects, Skills and Naukri preferences. Users can also add screenshots for reference when imported text is present. Never require them to retype visible sections.
3. **Confirm sections.** Pair each section with its source thumbnail and a short editable transcription. Open only the first issue. Offer **Correct text**, **Replace screenshot**, **Skip for now** and **This section is empty**. When everything is clear, **Confirm and review** takes one click.
4. **Review for [target role].** Lead with the Resumix score, job requirements covered and up to three useful changes. Each change shows the original, proposed text, evidence, job relevance and points affected. Offer **Apply**, **Edit**, **Skip** and **Undo**. Copy approved sections back to the platform manually.
5. **Change target job.** Reuse confirmed profile content. Re-evaluate the original and edited versions against the same new target. Discard old advice, keep approved edits as a separate draft and never publish automatically.

### Example journey

A user enters a LinkedIn link and targets **Frontend Developer**. The posting requires React, TypeScript and accessibility testing. Their checkout project shows React and TypeScript. Their headline says “Software developer”.

- **Headline suggestion** · “Frontend Developer | React”. The work entry supports both claims.
- **Rating** · The existing LinkedIn sample moves from 65 to 80. Expand the change to see +10 for the headline and +5 for role focus.
- **Job evidence** · 2 of 3 requirements remain documented. Repeating React earns no extra coverage. Ask “Have you tested the checkout with a keyboard or screen reader?” before suggesting a third claim.
- **Partial snapshot** · If only the header is visible, show a headline review and ask for experience. Withhold the total and unsupported rewrite.

## What “check profile” means

| What happened | User-facing status | Next action |
| --- | --- | --- |
| URL passes local validation | Link format checked | Offer an approved connection or ask for screenshots. This alone earns no points. |
| Authorised LinkedIn response returns the same canonical member URL | LinkedIn account matched | Compare the URLs on the server. Use only fields permitted for this purpose. |
| No connector, access declined, timeout or limited permissions | Screenshots needed | Keep link and target. Let the user proceed without connecting. |
| A visible profile handle agrees with the entered link | Screenshot link matches | This is a consistency check only. A cropped handle stays unconfirmed. |
| Authorised URL or visible profile handle conflicts | Check which profile to review | Pause the merge. Correct the link, reconnect or remove the conflicting source. Never merge different people. |
| A user confirms the extracted sections | Ready to review | Score the approved content. A user-confirmed draft does not prove ownership or authenticity. |

**Access decision.** [LinkedIn's Profile Details API](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/api-reference/identity-me) can return `basicInfo.profileUrl` with consent and the appropriate entitlement. Its basic response does not include all four review sections. [Ordinary LinkedIn sign-in](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2) alone cannot establish identity. [Development access](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/guides/quickstart) is for app administrators. [New Lite requests are closed](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/guides/upgrade-to-lite-tier). Check the app's eligible production access before offering account matching.

For Naukri, start with a reference link and screenshots. No approved candidate-profile connector has been established in this project. A generic signed-in dashboard URL cannot identify an individual. Use platform-specific fields even without a link. Never scrape a profile, follow arbitrary URLs, automate a login or ask an AI to simulate opening a page. See [LinkedIn's automation guidance](https://www.linkedin.com/help/linkedin/answer/a1340567).

## Build in this order

### 9A · Replace the sample-first entry

- Keep the protected `/profile-review` route. In `ProfileReviewClient.tsx`, start on an empty intake screen. Move `createSampleDraft` behind **Try a sample**. Preserve the current `ProfileSectionEditor` as the manual and correction path.
- Use one small intake component and one snapshot review component. Keep independent LinkedIn and Naukri state. Reuse `SegmentPicker`, `Input`, `Disclosure`, `Notice`, `ProfileScoreCard` and `ProfileSuggestionsPanel`.
- Introduce `src/lib/profile-source.ts` for a source schema, link comparison and section provenance. Keep `ProfileReviewDraft` for approved text. Continue rejecting bare URLs in content fields and `POST /api/ai/profile-review`.
- Validate a parsed HTTPS URL against exact supported hosts. Accept LinkedIn member paths such as `linkedin.com/in/<handle>`. Remove tracking parameters, fragments and trailing slashes. Reject lookalike hosts, credentials, custom ports, redirect links, jobs and company pages. Keep Naukri links as references only. Offer screenshots for unsupported URLs.
- Link checking is local and costs no AI quota. Changing a link cannot carry an earlier account match or automatically attach its screenshots. Keep links out of page URLs, analytics and AI requests.

**Pass** · A fresh visit has no score, sample content or long text form. The user can begin with a link, screenshots or manual text.

### 9B · Check the source and isolate the optional account connection

- Define explicit states for format checked, account matched, unavailable, mismatch and user-confirmed content. Render these from application state. AI cannot set an account status.
- First ship the route without a required external account. When the project has appropriate access, add **Connect LinkedIn** behind a server-side capability flag. Reuse Clerk for the Resumix session. LinkedIn consent is a separate step.
- Follow the [LinkedIn authorisation flow](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/api-reference/authentication). Bind a short-lived, single-use OAuth state to the current session and requested profile. Exchange codes server-side, request minimal scope and compare the API URL with the entered URL. Keep OAuth secrets and tokens out of the browser, AI inputs and logs. Do not retain tokens after a one-time check.
- Use a same-origin popup or explicit return flow preserving the in-memory draft. Handle cancellation, expired sessions and account switches. Keep API identity fields separate from AI inputs. Require explicit permission for any additional import.

**Pass** · A valid-looking link, a screenshot, a name match and a failed connection can never produce an account-matched status. The full review remains usable without provider approval.

### 9C · Read screenshots with consent

- Support image picker, drag-and-drop and clipboard paste. Start with up to five PNG, JPEG or WebP screenshots. Allow preview, crop, zoom, replace and removal. Suggest hiding contact details, photos, notifications, salary and other people's information. Avoid uploading irrelevant parts of the screen.
- Before sending, explain which provider receives the selected images and why. Show **Read screenshots**. Use one image per request, capped at 3 MB after local resizing, with a decoded pixel limit and safe format validation on the server. Keep well under the [default Vercel request limit](https://vercel.com/docs/functions/limitations#request-body-size). Use multipart uploads. Reject unreadable files before the model call.
- Add a protected `POST /api/ai/profile-snapshot` for extraction. Validate the session, origin, size, image bytes and dimensions. Use short deadlines, bounded retries and the existing quota system. Reserve one review allowance per bounded image batch with server-enforced limits and idempotent retries. Explain the separate optional advice charge before submission.
- The current `provider.ts` and `structured-runner.ts` accept text. Add an isolated image-capable adapter with typed output using [Gemini image input](https://ai.google.dev/gemini-api/docs/image-understanding). Only retry with an image-capable provider covered by the user's consent. Keep the existing text provider path intact. Offer manual correction when extraction fails.
- Run **Prompt A**. Group by source ID and section, keep the original wording, deduplicate overlapping captures and retain conflicting versions for review. A visible handle can be compared locally with the entered link. No face comparisons. Check the transcription beside the actual thumbnail.
- Use page memory for previews and drafts. Remove metadata before sending. Use no-store responses. Never persist images in Prisma, browser storage, feedback or logs. Revoke preview URLs on removal, reset and unmount. Make no promises about a provider's retention beyond its actual settings.

**Pass** · Two overlapping screenshots produce one editable section. Blurry, missing and conflicting passages never become silently accepted facts. A failed image can be replaced without losing the rest.

### 9D · Confirm evidence and calculate the rating

- Store the provenance of each candidate field separately, including source ID, section, exact excerpt, review status and revision. Only user-confirmed values enter `validateProfileDraft`. Never seed a live draft from a sample.
- Treat unseen, cropped, conflicting and uncertain sections as `skipped` until resolved. Reserve `empty` for explicit confirmation. The current scorer interprets blank supplied fields as empty. Initialise import statuses explicitly and test the cross-section checks. Avoid grading a rule that depends on an unseen section.
- A complete review needs a target role and supplied or explicitly empty sections. Require actual profile evidence before showing any rating. Use the first confirmed draft as the baseline. A selected resume can support a rewrite with permission. It cannot silently fill profile content or count as a visible job match.
- Reuse `scoreProfile` in `src/lib/profile-score.ts` for the original, preview and accepted edits. Preserve the 20 checks worth 5 points each. Partial reviews show checked sections and pending evidence, without extrapolating to 100.

| Current score area | LinkedIn | Naukri |
| --- | ---: | ---: |
| Headline | 20 | 15 |
| About or summary | 20 | 15 |
| Skills | 20 | 25 |
| Experience or projects | 30 | 25 |
| Role focus or preferences | 10 | 20 |
| **Total** | **100** | **100** |

**Job coverage** is a separate count. With a job description, use **Prompt B** to propose requirements with exact job quotes. Let the user correct the list. Count each distinct confirmed must-have once. Treat “React or Vue” as one alternative group. Require visible profile evidence for a match and show the supporting phrase. Keep preferred criteria separate. Resume-only evidence is a suggestion to add a fact. Unseen sections mean unknown coverage. Show a provisional count of confirmed matches only until the review is complete. With no posting or no clear requirements, give role-based guidance and omit the ratio.

**Pass** · The same approved profile, evidence and job produce the same breakdown. Changing the job changes the focus of advice. Repeating keywords, connecting an account or uploading more copies of a screenshot earns no points.

### 9E · Suggest changes and let the user approve

- Use **Prompt C** and the platform rules in the [prompt pack](PHASE_9_AI_PROMPTS.md). Extend the existing builders in `src/server/ai/profile-review.ts` and keep authentication, resume ownership checks, quotas and provider fallback in `src/app/api/ai/profile-review/route.ts`.
- Show exactly which additional evidence is shared before requesting suggestions. Today the builder includes non-selected context, passes a broad resume object and clips job text at 3,000 characters despite the 10,000-character input limit. Use a strict evidence allowlist and process the complete validated posting or visibly ask for a shorter one.
- Show at most three changes. Link each recommendation to the specific job requirement, profile section and supporting excerpt. If evidence is missing, ask a question. Never invent years, skills, seniority, numbers or outcomes.
- Recompute preview deltas with `previewSuggestionDelta`. Use a revision covering platform, link, snapshot set, target, resume version, confirmed fields and selections. Invalidate cached advice and ignore late responses on any change. Recheck evidence before applying and keep undo and copy available.
- Preserve rule-based tips, manual editing and retry after failure. Update the feedback disclosure to exclude screenshots, links and private details by default.

**Pass** · Applying and undoing a change restores both the text and its breakdown. An answer for an old job or another profile cannot modify the active draft.

### 9F · Test and release locally first

| Area | Release checks |
| --- | --- |
| Sources | Signed-out access, malformed URL, unsupported link, denied consent, replayed callback, URL mismatch, Naukri reference, no connector configured. |
| Images | Phone and desktop captures, duplicates, different profiles, cropped sections, image instructions, private data, oversized files, quota, partial failure and removal. |
| Scoring and AI | Graduates, career switches, alternative requirements, contradictory sources, skills found only in the job, late responses, neutral edits, unchanged scores and undo. Use the prompt pack's fixtures. |
| UI | Mobile 320px through desktop, both themes, keyboard and focus order, screen-reader status, 200% zoom, readable thumbnails, no horizontal overflow. |
| Regression | Update sample-first expectations in `e2e/profile-review.spec.ts` and component tests. Extend profile-score and route tests. Update `docs/SCAN_VERIFICATION.md` when behaviour changes. Run lint, TypeScript, Jest, build and Playwright. |

**Visual rules** · Retain the existing blue actions, navy summary, lime dial, clear borders and subtle elevation. Use 28–36px headings, bold 14px labels, 16px fields and 44px touch targets. Use one main action per screen. Put the score above suggestions on phones. Keep supporting proof behind **View source**. Show real pending steps only.

**First delivery** · Build 9A, 9B's local checks and 9C's screenshot path together. Then connect the confirmed evidence to 9D and 9E. Keep the optional account connector independent of launch. No new SQL migration is planned for in-memory reviews.

## What follows

- **Phase 10 · Job search management.** Save the role, posting and chosen resume version with an application. Add status, outreach drafts and opt-in follow-up reminders. Ask before carrying any review content into a saved application.
- **Phase 11 · Interview preparation.** Use the chosen role and confirmed work examples to ask technical and HR questions. Review each answer for evidence, relevance and clarity, then offer a retry. Keep practice history opt-in.
