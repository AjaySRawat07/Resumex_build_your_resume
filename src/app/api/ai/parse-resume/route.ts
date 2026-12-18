import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Type, type Schema } from "@google/genai";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AI_MODEL, getGeminiClient } from "@/server/ai/client";
import {
  blendHybridAtsScore,
  computeDeterministicAtsScore,
} from "@/server/ai/ats-scorer";
import { fenceXmlData, RESUMIX_SYSTEM_INSTRUCTION } from "@/server/ai/prompts";
import { enforceAuthenticatedAiQuota } from "@/server/ai/rateLimit";
import { extractPdf } from "@/server/ai/extract-pdf";
import { normalizeScanText, scorePlainText } from "@/server/ai/scan-text";
import { logAiUsage } from "@/server/ai/telemetry";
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

function isPdfMagicHeader(buffer: Buffer): boolean {
  if (buffer.byteLength < 5) return false;
  return (
    buffer[0] === 0x25 && // %
    buffer[1] === 0x50 && // P
    buffer[2] === 0x44 && // D
    buffer[3] === 0x46 && // F
    buffer[4] === 0x2d // -
  );
}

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
  SERVICE_UNAVAILABLE: [
    503,
    "The scan service is temporarily unavailable. Please retry.",
  ],
} as const;

export async function POST(request: Request) {
  const startedAt = Date.now();
  const requestId = randomUUID();
  let stage = "auth";
  function fail(code: keyof typeof failures, cause?: unknown, retry?: number) {
    const [status, error] = failures[code];
    logFailure(stage, code, error, requestId, cause);
    return NextResponse.json(
      { error, code, requestId },
      { status, headers: retry ? { "Retry-After": String(retry) } : undefined }
    );
  }
  try {
    const { userId } = await auth();
    if (!userId) return fail("UNAUTHORIZED");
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
      if (file.type !== "application/pdf" || !isPdfMagicHeader(pdfBuffer))
        return fail("PDF_CORRUPT");
      stage = "pdf-extraction";
      const result = await extractPdf(pdfBuffer);
      if (result.code) return fail(result.code);
      text = result.text;
    }
    if (text.length < 40) return fail("RESUME_TOO_SHORT");
    if (text.length > 50000 || jobDescription.length > 50000)
      return fail("TEXT_TOO_LONG");
    stage = "scoring";
    const score = scorePlainText(text, jobDescription);
    stage = "quota";
    const quota = await enforceAuthenticatedAiQuota(userId);
    if (!quota.allowed)
      return fail("RATE_LIMITED", undefined, quota.retryAfterSeconds);
    stage = "provider";
    try {
      return await analyze({
        text,
        jobDescription,
        userId,
        startedAt,
        pdfBuffer,
        onStage: (value) => {
          stage = value;
        },
      });
    } catch (err) {
      const warning =
        "AI analysis is unavailable. Showing rules-based scores only. Retry for editor import.";
      logFailure(stage, "AI_UNAVAILABLE", warning, requestId, err);
      await logAiUsage({
        userId,
        feature: "parse_resume",
        latencyMs: Date.now() - startedAt,
        status: "error",
      });
      return NextResponse.json({
        code: "AI_UNAVAILABLE",
        warning,
        requestId,
        atsReport: {
          overallScore: score.score,
          keywordMatch: score.keywordScore,
          atsFormatting: score.formattingScore,
          quantifiedImpact: score.impactScore,
          missingKeywords: score.missingKeywords,
          actionableFixes: score.fixes.map((f) => f.suggestion),
          verdictLabel: "Rules-based score",
        },
      });
    }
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
  onStage,
}: {
  text: string;
  jobDescription: string;
  userId: string;
  startedAt: number;
  pdfBuffer?: Buffer;
  onStage: (stage: string) => void;
}) {
  const client = getGeminiClient();
  const prompt = [
    "Read the resume text thoroughly and perform two tasks:",
    fenceXmlData("resume_data", text),
    "1) Extract ALL structured resume content accurately into parsedResume without inventing jobs, companies, tools, or degrees. Leave unknown fields as empty strings. Group skills into clean categories.",
    "2) Audit the resume honestly against Applicant Tracking Systems (and the target job description below if provided) to produce atsReport.",
    jobDescription
      ? fenceXmlData("job_description", jobDescription)
      : "No Target Job Description was provided — score general ATS readiness, keyword clarity, layout parseability, and quantified XYZ impact.",
    "For actionableFixes, return 3 to 5 concise, high-impact improvements starting with action verbs.",
    "For verdictLabel, pick one short phrase: 'Strong Match', 'Good Foundation', or 'Needs Tailoring'.",
  ].join("\n\n");

  const aiResponse = await client.models.generateContent({
    model: AI_MODEL,
    contents: prompt,
    config: {
      abortSignal: AbortSignal.timeout(20_000),
      systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: geminiResponseSchema,
      temperature: 0.2,
    },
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
  const hybrid = blendHybridAtsScore(deterministic, {
    score: clampScore(structured.atsReport.overallScore),
    keywordScore: clampScore(structured.atsReport.keywordMatch),
    formattingScore: clampScore(structured.atsReport.atsFormatting),
    impactScore: clampScore(structured.atsReport.quantifiedImpact),
    matchedKeywords: [],
    missingKeywords: structured.atsReport.missingKeywords
      .map((k) => k.trim())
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
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 5);

  const atsReport = {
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

  return NextResponse.json({
    parsedResume: normalizedResume,
    atsReport,
  });
}
