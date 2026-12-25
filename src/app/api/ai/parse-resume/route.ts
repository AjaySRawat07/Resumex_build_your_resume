import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { shouldMountClerkProvider } from "@/lib/clerk-config";
import { Type, type Schema } from "@google/genai";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateReply } from "@/server/ai/provider";
import {
  blendHybridAtsScore,
  computeDeterministicAtsScore,
} from "@/server/ai/ats-scorer";
import { buildScanPrompt } from "@/server/ai/prompts";
import { enforceAuthenticatedAiQuota } from "@/server/ai/rateLimit";
import {
  extractPdf,
  findPdfHeaderOffset,
  isAllowedPdfMime,
} from "@/server/ai/extract-pdf";
import {
  computeMatchingRoles,
  mergeRecommendedRoles,
  type RecommendedRole,
} from "@/server/ai/role-matcher";
import { normalizeScanText, scorePlainText } from "@/server/ai/scan-text";
import { logAiUsage } from "@/server/ai/telemetry";
import {
  consumeGuestReviewAllowance,
  GUEST_FREE_REVIEW_LIMIT,
  peekGuestReviewAllowance,
} from "@/server/security/guest-scan-limit";
import { logFailure } from "@/server/security/sanitize-error";
import { uploadResumeFile } from "@/server/supabase/admin";
import {
  resumeDataInputSchema,
  type ResumeData,
  type ResumeSectionKey,
} from "@/types/resume";

export const runtime = "nodejs";

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

const DEFAULT_SECTION_ORDER: ResumeSectionKey[] = [
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
];

const rawGeminiOutputSchema = z.object({
  parsedResume: z.object({
    personalInfo: z.object({
      fullName: z.string().catch(""),
      role: z.string().catch(""),
      email: z.string().catch(""),
      phone: z.string().catch(""),
      location: z.string().catch(""),
      linkedin: z.string().catch(""),
      github: z.string().catch(""),
      portfolio: z.string().catch(""),
    }),
    summary: z.string().catch(""),
    experience: z
      .array(
        z.object({
          company: z.string().catch(""),
          role: z.string().catch(""),
          location: z.string().catch(""),
          startDate: z.string().catch(""),
          endDate: z.string().catch(""),
          bullets: z.array(z.string()).catch([]),
        })
      )
      .catch([]),
    projects: z
      .array(
        z.object({
          name: z.string().catch(""),
          techStack: z.string().catch(""),
          link: z.string().catch(""),
          bullets: z.array(z.string()).catch([]),
        })
      )
      .catch([]),
    education: z
      .array(
        z.object({
          institution: z.string().catch(""),
          degree: z.string().catch(""),
          field: z.string().catch(""),
          startDate: z.string().catch(""),
          endDate: z.string().catch(""),
          gpa: z.string().optional().catch(""),
        })
      )
      .catch([]),
    skills: z
      .array(
        z.object({
          category: z.string().catch("Core Skills"),
          items: z.array(z.string()).catch([]),
        })
      )
      .catch([]),
  }),
  atsReport: z.object({
    overallScore: z.number().min(0).max(100),
    keywordMatch: z.number().min(0).max(100),
    atsFormatting: z.number().min(0).max(100),
    quantifiedImpact: z.number().min(0).max(100),
    missingKeywords: z.array(z.string()).catch([]),
    actionableFixes: z.array(z.string()).catch([]),
    verdictLabel: z.string().catch("Good Foundation"),
  }),
  recommendedRoles: z
    .array(
      z.object({
        title: z.string().catch(""),
        matchScore: z.number().catch(70),
        summary: z.string().catch(""),
        matchedSkills: z.array(z.string()).catch([]),
      })
    )
    .optional()
    .catch([]),
});

const geminiResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    parsedResume: {
      type: Type.OBJECT,
      properties: {
        personalInfo: {
          type: Type.OBJECT,
          properties: {
            fullName: { type: Type.STRING },
            role: { type: Type.STRING },
            email: { type: Type.STRING },
            phone: { type: Type.STRING },
            location: { type: Type.STRING },
            linkedin: { type: Type.STRING },
            github: { type: Type.STRING },
            portfolio: { type: Type.STRING },
          },
          required: [
            "fullName",
            "role",
            "email",
            "phone",
            "location",
            "linkedin",
            "github",
            "portfolio",
          ],
        },
        summary: { type: Type.STRING },
        experience: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              company: { type: Type.STRING },
              role: { type: Type.STRING },
              location: { type: Type.STRING },
              startDate: { type: Type.STRING },
              endDate: { type: Type.STRING },
              bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "company",
              "role",
              "location",
              "startDate",
              "endDate",
              "bullets",
            ],
          },
        },
        projects: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              techStack: { type: Type.STRING },
              link: { type: Type.STRING },
              bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["name", "techStack", "link", "bullets"],
          },
        },
        education: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              institution: { type: Type.STRING },
              degree: { type: Type.STRING },
              field: { type: Type.STRING },
              startDate: { type: Type.STRING },
              endDate: { type: Type.STRING },
              gpa: { type: Type.STRING },
            },
            required: [
              "institution",
              "degree",
              "field",
              "startDate",
              "endDate",
            ],
          },
        },
        skills: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              items: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["category", "items"],
          },
        },
      },
      required: [
        "personalInfo",
        "summary",
        "experience",
        "projects",
        "education",
        "skills",
      ],
    },
    atsReport: {
      type: Type.OBJECT,
      properties: {
        overallScore: { type: Type.INTEGER },
        keywordMatch: { type: Type.INTEGER },
        atsFormatting: { type: Type.INTEGER },
        quantifiedImpact: { type: Type.INTEGER },
        missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        actionableFixes: { type: Type.ARRAY, items: { type: Type.STRING } },
        verdictLabel: { type: Type.STRING },
      },
      required: [
        "overallScore",
        "keywordMatch",
        "atsFormatting",
        "quantifiedImpact",
        "missingKeywords",
        "actionableFixes",
        "verdictLabel",
      ],
    },
    recommendedRoles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          matchScore: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["title", "matchScore", "summary", "matchedSkills"],
      },
    },
  },
  required: ["parsedResume", "atsReport"],
};

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 70;
  return Math.max(0, Math.min(100, Math.round(value)));
}

const failures = {
  PDF_TOO_LARGE: [413, "Use a PDF up to 5 MB and 50 pages."],
  PDF_CORRUPT: [400, "Invalid PDF. Export a standard PDF with a %PDF- header."],
  PDF_UNREADABLE: [
    422,
    "We couldn't read this PDF's structure or text streams. Re-export it via Print to PDF or paste your resume text instead.",
  ],
  PDF_ENCRYPTED: [422, "Unlock your PDF or paste your resume text instead."],
  PDF_NO_TEXT: [
    422,
    "Fewer than 200 selectable characters found. Paste your resume text instead.",
  ],
  JD_TOO_SHORT: [
    422,
    "Enter at least 20 characters for the job description or leave it blank.",
  ],
  RESUME_TOO_SHORT: [422, "Paste at least 40 characters of resume text."],
  REQUEST_TOO_LARGE: [
    413,
    "Request too large. Use a file up to 5 MB and text fields up to 50,000 characters.",
  ],
  TEXT_TOO_LONG: [413, "Limit each text field to 50,000 characters."],
  INVALID_INPUT: [
    400,
    "Send a PDF or pasted resume text and an optional job description.",
  ],
  RATE_LIMITED: [429, "Scan limit reached. Please try again later."],
  UNAUTHORIZED: [401, "Sign in to scan your resume."],
  FREE_LIMIT_REACHED: [
    401,
    `Only ${GUEST_FREE_REVIEW_LIMIT} free resume reviews are available without signing in. Please log in to continue.`,
  ],
  SERVICE_UNAVAILABLE: [
    503,
    "The scan service is temporarily unavailable. Please retry.",
  ],
} as const;

interface GuestAllowancePayload {
  limit: number;
  used: number;
  remaining: number;
}

function withSetCookies(headers: Headers, cookies: readonly string[]): Headers {
  for (const cookie of cookies) {
    headers.append("Set-Cookie", cookie);
  }
  return headers;
}

async function scanSession() {
  try { return await auth(); }
  catch (error) {
    if (!shouldMountClerkProvider()) return { userId: null };
    throw error;
  }
}

export async function GET(request: Request) {
  try {
    const { userId } = await scanSession();
    if (userId) {
      return NextResponse.json(
        { authenticated: true, guestAllowance: null },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const allowance = await peekGuestReviewAllowance(request);
    const headers = withSetCookies(
      new Headers({ "Cache-Control": "no-store" }),
      allowance.setCookies
    );
    return NextResponse.json(
      {
        authenticated: false,
        guestAllowance: {
          limit: allowance.limit,
          used: allowance.used,
          remaining: allowance.remaining,
        },
      },
      { status: 200, headers }
    );
  } catch {
    return NextResponse.json(
      {
        authenticated: false,
        guestAllowance: {
          limit: GUEST_FREE_REVIEW_LIMIT,
          used: 0,
          remaining: GUEST_FREE_REVIEW_LIMIT,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const requestId = randomUUID();
  let stage = "auth";
  function fail(
    code: keyof typeof failures,
    cause?: unknown,
    retry?: number,
    extra?: Record<string, unknown>,
    cookies?: readonly string[]
  ) {
    const [status, error] = failures[code];
    logFailure(stage, code, error, requestId, cause);
    const headers = new Headers();
    if (retry) headers.set("Retry-After", String(retry));
    if (cookies?.length) withSetCookies(headers, cookies);
    return NextResponse.json(
      { error, code, requestId, ...extra },
      { status, headers }
    );
  }
  try {
    const { userId } = await scanSession();
    if (!userId) {
      const preview = await peekGuestReviewAllowance(request);
      if (!preview.allowed) {
        return fail(
          "FREE_LIMIT_REACHED",
          undefined,
          undefined,
          {
            guestAllowance: {
              limit: preview.limit,
              used: preview.used,
              remaining: 0,
            },
          },
          preview.setCookies
        );
      }
    }
    stage = "multipart";
    if (
      Number(request.headers.get("content-length")) >
      MAX_PDF_BYTES + 256 * 1024
    )
      return fail("REQUEST_TOO_LARGE");
    const form = await request.formData().catch(() => null);
    if (
      !form ||
      [...form.keys()].some(
        (k) => !["file", "resumeText", "jobDescription"].includes(k)
      ) ||
      ["file", "resumeText", "jobDescription"].some(
        (k) => form.getAll(k).length > 1
      )
    )
      return fail("INVALID_INPUT");
    const file = form.get("file");
    const raw = form.get("resumeText");
    const jd = form.get("jobDescription") ?? "";
    if (
      typeof jd !== "string" ||
      !(
        (file instanceof File && raw === null) ||
        (file === null && typeof raw === "string")
      )
    )
      return fail("INVALID_INPUT");
    stage = "normalization";
    if (jd.length > 50000 || (typeof raw === "string" && raw.length > 50000))
      return fail("TEXT_TOO_LONG");
    const jobDescription = normalizeScanText(jd);
    if (jd.trim() && jobDescription.length < 20) return fail("JD_TOO_SHORT");
    let text = typeof raw === "string" ? normalizeScanText(raw) : "";
    let pdfBuffer: Buffer | undefined;
    if (file instanceof File) {
      stage = "pdf-validation";
      if (file.size > MAX_PDF_BYTES) return fail("PDF_TOO_LARGE");
      pdfBuffer = Buffer.from(await file.arrayBuffer());
      const headerOffset = findPdfHeaderOffset(pdfBuffer);
      if (!isAllowedPdfMime(file) || headerOffset < 0)
        return fail("PDF_CORRUPT");
      stage = "pdf-extraction";
      const result = await extractPdf(pdfBuffer, headerOffset);
      if ("code" in result) return fail(result.code, result.cause);
      text = result.text;
      if (headerOffset > 0) pdfBuffer = pdfBuffer.subarray(headerOffset);
    }
    if (text.length < 40) return fail("RESUME_TOO_SHORT");
    if (text.length > 50000 || jobDescription.length > 50000)
      return fail("TEXT_TOO_LONG");
    stage = "scoring";
    const score = scorePlainText(text, jobDescription);
    const deterministicRoles = computeMatchingRoles(text);
    stage = "quota";
    let guestCookies: string[] = [];
    let guestAllowance: GuestAllowancePayload | undefined;
    if (userId) {
      const quota = await enforceAuthenticatedAiQuota(userId);
      if (!quota.allowed)
        return fail("RATE_LIMITED", undefined, quota.retryAfterSeconds);
    } else {
      const guestQuota = await consumeGuestReviewAllowance(request);
      guestCookies = guestQuota.setCookies;
      guestAllowance = {
        limit: guestQuota.limit,
        used: guestQuota.used,
        remaining: guestQuota.remaining,
      };
      if (!guestQuota.allowed) {
        return fail(
          "FREE_LIMIT_REACHED",
          undefined,
          undefined,
          { guestAllowance },
          guestCookies
        );
      }
    }
    const initial = {
      breakdown: score.breakdown,
      deterministicScore: score.score,
      targeted: Boolean(jobDescription),
    };
    const finish = async () => {
      stage = "provider";
      try {
        return await analyze({
          text,
          jobDescription,
          userId: userId ?? null,
          startedAt,
          pdfBuffer,
          deterministicRoles,
          guestAllowance,
          guestCookies,
          signal: request.signal,
          onStage: (value) => {
            stage = value;
          },
        });
      } catch (err) {
        const warning =
          "AI analysis is unavailable. Showing rules-based scores only. Retry for editor import.";
        logFailure(stage, "AI_UNAVAILABLE", warning, requestId, err);
        if (userId) {
          await logAiUsage({
            userId,
            feature: "parse_resume",
            latencyMs: Date.now() - startedAt,
            status: "error",
          });
        }
        const headers = withSetCookies(new Headers(), guestCookies);
        return NextResponse.json(
          {
            code: "AI_UNAVAILABLE",
            warning,
            requestId,
            ...(guestAllowance ? { guestAllowance } : {}),
            recommendedRoles: deterministicRoles,
            atsReport: {
              ...initial,
              matchedKeywords: score.matchedKeywords,
              overallScore: score.score,
              keywordMatch: score.keywordScore,
              atsFormatting: score.formattingScore,
              quantifiedImpact: score.impactScore,
              missingKeywords: score.missingKeywords,
              actionableFixes: score.fixes.map((f) => f.suggestion),
              verdictLabel: "Rules-based score",
            },
          },
          { headers }
        );
      }
    };
    if (!request.headers.get("accept")?.includes("application/x-ndjson"))
      return await finish();
    // Send the actual text checks while the provider evaluates the same input.
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue(
          encoder.encode(JSON.stringify({ preliminary: initial }) + "\n")
        );
        const response = await finish();
        controller.enqueue(encoder.encode((await response.text()) + "\n"));
        controller.close();
      },
    });
    const streamHeaders = withSetCookies(
      new Headers({
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-store, no-transform",
      }),
      guestCookies
    );
    return new Response(stream, {
      headers: streamHeaders,
    });
  } catch (err) {
    return fail("SERVICE_UNAVAILABLE", err);
  }
}

async function analyze({
  text,
  jobDescription,
  userId,
  startedAt,
  pdfBuffer,
  deterministicRoles,
  guestAllowance,
  guestCookies,
  onStage,
  signal,
}: {
  text: string;
  jobDescription: string;
  userId: string | null;
  startedAt: number;
  pdfBuffer?: Buffer;
  deterministicRoles: RecommendedRole[];
  guestAllowance?: GuestAllowancePayload;
  guestCookies: readonly string[];
  signal: AbortSignal;
  onStage: (stage: string) => void;
}) {
  const aiResponse = await generateReply({
    contents: buildScanPrompt(text, jobDescription),
    signal,
    schema: geminiResponseSchema,
    temperature: 0.2,
    acceptsJson: (value) => rawGeminiOutputSchema.safeParse(value).success,
  });

  onStage("provider-json");
  const parsedJson = JSON.parse(aiResponse.text ?? "");
  onStage("provider-schema");
  const structured = rawGeminiOutputSchema.parse(parsedJson);

  const normalizedResume: ResumeData = resumeDataInputSchema.parse({
    personalInfo: {
      fullName:
        structured.parsedResume.personalInfo.fullName.trim() || "Candidate",
      role: structured.parsedResume.personalInfo.role.trim(),
      email: structured.parsedResume.personalInfo.email.trim(),
      phone: structured.parsedResume.personalInfo.phone.trim(),
      location: structured.parsedResume.personalInfo.location.trim(),
      linkedin: structured.parsedResume.personalInfo.linkedin.trim(),
      github: structured.parsedResume.personalInfo.github.trim(),
      portfolio: structured.parsedResume.personalInfo.portfolio.trim(),
    },
    summary: structured.parsedResume.summary.trim(),
    experience: structured.parsedResume.experience
      .filter((e) => e.company.trim() || e.role.trim())
      .map((e, idx) => ({
        id: `exp-${idx + 1}-${randomUUID().slice(0, 6)}`,
        company: e.company.trim(),
        role: e.role.trim(),
        location: e.location.trim(),
        startDate: e.startDate.trim(),
        endDate: e.endDate.trim() || "Present",
        bullets: e.bullets.map((b) => b.trim()).filter(Boolean),
      })),
    projects: structured.parsedResume.projects
      .filter((p) => p.name.trim())
      .map((p, idx) => ({
        id: `proj-${idx + 1}-${randomUUID().slice(0, 6)}`,
        name: p.name.trim(),
        techStack: p.techStack.trim(),
        link: p.link.trim(),
        bullets: p.bullets.map((b) => b.trim()).filter(Boolean),
      })),
    education: structured.parsedResume.education
      .filter((ed) => ed.institution.trim() || ed.degree.trim())
      .map((ed, idx) => ({
        id: `edu-${idx + 1}-${randomUUID().slice(0, 6)}`,
        institution: ed.institution.trim(),
        degree: ed.degree.trim(),
        field: ed.field.trim(),
        startDate: ed.startDate.trim(),
        endDate: ed.endDate.trim(),
        gpa: ed.gpa?.trim() || undefined,
      })),
    skills: structured.parsedResume.skills
      .filter((sg) => sg.items.length > 0)
      .map((sg, idx) => ({
        id: `sk-${idx + 1}-${randomUUID().slice(0, 6)}`,
        category: sg.category.trim() || "Skills",
        items: sg.items.map((item) => item.trim()).filter(Boolean),
      })),
    sectionOrder: DEFAULT_SECTION_ORDER,
  });

  const deterministic = computeDeterministicAtsScore(
    normalizedResume,
    jobDescription,
    { text }
  );
  const refinedDeterministicRoles = computeMatchingRoles(text, normalizedResume);
  const recommendedRoles = mergeRecommendedRoles(
    refinedDeterministicRoles.length > 0
      ? refinedDeterministicRoles
      : deterministicRoles,
    structured.recommendedRoles, 4, text
  );
  const hybrid = blendHybridAtsScore(deterministic, {
    score: clampScore(structured.atsReport.overallScore),
    keywordScore: clampScore(structured.atsReport.keywordMatch),
    formattingScore: clampScore(structured.atsReport.atsFormatting),
    impactScore: clampScore(structured.atsReport.quantifiedImpact),
    matchedKeywords: [],
    missingKeywords: structured.atsReport.missingKeywords
      .map((k) => k.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 10),
    fixes: structured.atsReport.actionableFixes
      .map((f) => f.trim())
      .filter(Boolean)
      .slice(0, 5)
      .map((suggestion) => ({
        section: "ATS Audit",
        issue: suggestion,
        suggestion,
      })),
  });

  const overallScore = hybrid.score;
  const keywordMatch = hybrid.keywordScore;
  const atsFormatting = hybrid.formattingScore;
  const quantifiedImpact = hybrid.impactScore;
  const missingKeywords = hybrid.missingKeywords;
  const actionableFixes = structured.atsReport.actionableFixes
    .map((f) => f.trim().slice(0, 500))
    .filter(Boolean)
    .slice(0, 5);

  const atsReport = {
    breakdown: hybrid.breakdown,
    targeted: Boolean(jobDescription),
    deterministicScore: hybrid.deterministicScore,
    semanticScore: hybrid.semanticScore,
    matchedKeywords: hybrid.matchedKeywords,
    overallScore,
    keywordMatch,
    atsFormatting,
    quantifiedImpact,
    missingKeywords,
    actionableFixes:
      actionableFixes.length > 0
        ? actionableFixes
        : deterministic.fixes.map((f) => f.suggestion).slice(0, 4),
    verdictLabel:
      structured.atsReport.verdictLabel.trim() ||
      (overallScore >= 85
        ? "Strong Match"
        : overallScore >= 70
          ? "Good Foundation"
          : "Needs Tailoring"),
  };

  if (userId) {
    await logAiUsage({
      userId,
      feature: pdfBuffer ? "parse_resume_pdf" : "parse_resume_text",
      latencyMs: Date.now() - startedAt,
      tokens: aiResponse.usageMetadata?.totalTokenCount ?? 0,
      status: "ok",
    });

    // Best-effort archive in private Supabase Storage bucket using UUID filename
    if (
      pdfBuffer &&
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      try {
        const storagePath = `${userId}/${Date.now()}-${randomUUID()}.pdf`;
        await uploadResumeFile({
          path: storagePath,
          file: pdfBuffer,
          contentType: "application/pdf",
          upsert: false,
        });
      } catch {
        // Non-fatal if bucket has not been provisioned yet
      }
    }
  }

  const headers = withSetCookies(new Headers(), guestCookies);
  return NextResponse.json(
    {
      parsedResume: normalizedResume,
      atsReport,
      recommendedRoles,
      ...(guestAllowance ? { guestAllowance } : {}),
    },
    { headers }
  );
}
