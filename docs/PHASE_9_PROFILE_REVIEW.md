# Phase 9 · Social profile intelligence

**Proposed first release** · Give signed-in users a clear answer to “What should I change on my profile for this role?” Start with LinkedIn, then run the same workflow with Naukri-specific fields and checks.

**Choose a platform → Paste sections → Review score → Approve changes → Copy updates**

Keep the draft in page memory. People paste their own text and publish their own changes. This version needs no social login, scraping, new database table or additional provider key. Leave profile history for a separate opt-in feature.

## 9.1 · Build one review screen

1. Create `src/app/(protected)/profile-review/page.tsx` with the existing `studio` theme, page title and signed-in navigation. Start with a sample profile for each platform.
2. Use `SegmentPicker` for **LinkedIn** and **Naukri**. Keep drafts separate when switching. Show one main action per step. On mobile, stack the score above the corrections.
3. Use Plus Jakarta Sans, 28–36px page titles, 20px section titles, bold 14px labels, 16px inputs and 44px minimum tap targets. Retain the navy score panel, lime dial and blue actions. Keep the scoring detail collapsed and open only the first correction.

**Ready when** both examples work with a keyboard and at 320px without clipping, even with long job titles.

## 9.2 · Collect just enough evidence

Ask for a target role and at least one profile section. Offer an optional job description for suggested wording. Let the user pick a saved resume to confirm facts if they choose. A target role or job description alone never proves experience.

| LinkedIn | Naukri |
| --- | --- |
| Headline | Resume headline |
| About | Profile summary |
| Skills | Key skills |
| Experience or projects | Employment or projects |
| Role focus checked across the supplied text | Desired role and location or remote preference |

Define a shared Zod schema with platform-specific fields in `src/lib/profile-review.ts`. Trim text, limit field and request sizes, reject URL-only submissions and label errors beside the field. Ask for neither contact details nor salary. Offer **Use projects** to people starting their careers.

Distinguish **Skip for now** from **My profile has no section**. A skipped section stays unrated. An explicitly empty section earns zero and gets a writing prompt. Show section feedback for partial reviews. Show a total only after every scored section has been supplied or confirmed empty.

## 9.3 · Make the rating reproducible

Build a pure `scoreProfile` function in `src/lib/profile-score.ts` with versioned rules and unit tests. Call the same function on the original and edited drafts. Label the result **Resumix profile score**. It measures the text supplied and makes no prediction about platform rankings, recruiter views or hiring odds.

Each passing check earns five points. Each platform has 20 checks. These are proposed product rules to calibrate with sample profiles before release.

| Area | LinkedIn | Naukri | Proposed checks |
| --- | ---: | ---: | --- |
| Headline | 20 | 15 | Present, names the confirmed role, mentions a verified skill. LinkedIn also checks for a concise single line of up to 120 characters. |
| About or summary | 20 | 15 | Present, names a relevant skill, includes a concrete work or project example. LinkedIn also checks for a short opening sentence of up to 25 words. |
| Skills | 20 | 25 | Present, at least three unique skills, no duplicate entries, at least one skill supported by work or projects. Naukri also checks for a confirmed target skill in the first three entries. |
| Experience or projects | 30 | 25 | Present, names the project or role, describes an action, identifies a tool or method, states a result. LinkedIn also checks for a second distinct contribution. Qualitative outcomes count. |
| Role focus or preferences | 10 | 20 | LinkedIn checks that the role appears in the summary and a headline skill is backed by experience. Naukri checks for a desired role, agreement with the target role, a location or remote preference, and a desired role reflected in the summary. |
| **Total** | **100** | **100** | Sum the passed checks once each. |

Use case-insensitive whole terms, explicit aliases and de-duplicated skill lists. Keep punctuation meaningful in skill names such as C++ and C#. Require a supplied value before awarding any formatting points. For subjective checks such as a stated result, show the matched phrase and allow the user to confirm or correct the evidence. Record the reason and earned points for each check. Keep job-specific keyword suggestions separate from this rating.

**Example** · A LinkedIn headline of “Software developer” earns 10/20 for being present and concise. If the existing experience confirms the role and React, “Frontend Developer | React” earns 20/20. The experience also supports the headline skill, adding 5 points for role focus. A 65/100 total becomes 80/100. Show both changes in the breakdown.

## 9.4 · Add optional AI corrections

1. Show the rule-based score immediately. On **Suggest edits**, explain what text will be sent. Submit only selected sections and relevant confirmed evidence to `POST /api/ai/profile-review`. Keep scores and manual editing available without AI.
2. Keep the existing protected route and origin checks in `src/proxy.ts`. Verify the session in the handler, validate input and enforce `enforceAuthenticatedAiQuota`. Check ownership server-side before reading a selected resume.
3. Add separate prompt builders in `src/server/ai/profile-review.ts`. LinkedIn should clarify the headline, opening and achievements. Naukri should prioritise the target role, supported skills and employment summary. Treat pasted material as data with `fenceXmlData`. Never follow instructions in it.
4. Reuse `runStructuredGeminiJson` and the configured fallback in `provider.ts`. Require at most three suggestions, each with `section`, `before`, `after`, `reason` and `evidence`. The model supplies no points.
5. Verify the original passage and source evidence against the input. Use `checkNoNewFacts` as one guard. Reject unsupported employers, dates, skills, seniority, outcomes and numbers. If evidence is missing, ask for the fact. Never invent it.
6. On timeout, invalid output or quota exhaustion, keep the draft, score and rule-based tips. Offer retry when available. Log operational metadata only and keep profile text out of logs, URLs and analytics.

## 9.5 · Let the user decide

- Reuse `ScoreDial` and `Disclosure` for the original rating, current rating and expandable reasons. Show the three most useful fixes first. Explain each in one sentence.
- Use `WordDiffView` inside a readable comparison. Offer **Apply**, **Edit**, **Skip** and **Undo**. Recalculate from the resulting text. Some edits improve wording without changing points.
- Invalidate a suggestion if its source changed. Ignore late responses for a previous platform or draft. Keep the original text available for comparison.
- Provide **Copy section** with a manual selection fallback. Never change the saved resume or external profile. Add both platforms to `src/lib/feedback.ts` for `AiFeedback` and let the user review what they send.

## 9.6 · Test and release

| Check | Release condition |
| --- | --- |
| Scoring | Fixtures cover graduates, career changes, empty and skipped sections, duplicate skills, aliases, unchanged scores and undo. Every displayed total matches the breakdown. |
| AI and privacy | Tests cover signed-out and cross-account access, pasted instructions, unsupported claims, quota, fallback and a stale response. No raw profile in telemetry. |
| Interaction | Playwright covers both platforms from paste to copy, independent drafts, errors and clipboard denial. Confirm keyboard focus, screen-reader announcements, 200% zoom, reduced motion and both themes at phone, tablet and desktop widths. |
| Integration | Run lint, type checks, Jest, production build and Playwright. Recheck resume scoring, editing and PDF export. |

After both flows pass, replace the unused **Coming Soon** component in `src/components/shared/SocialReview.tsx` and its placeholder test. Add one signed-in **Profile review** link in `src/config/navigation.ts`. Update desktop and mobile workspace handling in `Navbar.tsx`, including the account controls. Update the scan verification checklist before enabling the link.

## What follows

### Phase 10 · Job search management

1. Save each application with company, role, job description, selected resume version, status and next action. Start with a list and status filters.
2. Draft recruiter outreach from confirmed facts. Let the user edit and copy it. Require explicit approval before any future send.
3. Add opt-in follow-up reminders with a time zone, snooze and cancel. Prevent duplicate reminders and stop them when the application closes.

### Phase 11 · Interview preparation

1. Start from an application or a selected resume and target role. Let the user choose technical, HR or mixed practice.
2. Ask one question at a time using the chosen resume version and role. Offer a follow-up tied to the answer.
3. Assess relevance, evidence and clarity, plus correctness for technical answers. Quote a useful part of the answer, suggest one improvement and allow a retry. Ask before saving interview history.
