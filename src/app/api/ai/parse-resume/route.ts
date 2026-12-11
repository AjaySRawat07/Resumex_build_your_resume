import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Type, type Schema } from "@google/genai";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hasValidClerkPublishableKey } from "@/lib/clerk-config";
import { AI_MODEL, getGeminiClient } from "@/server/ai/client";
import {
  blendHybridAtsScore,
  computeDeterministicAtsScore,
} from "@/server/ai/ats-scorer";
import { fenceXmlData, RESUMIX_SYSTEM_INSTRUCTION } from "@/server/ai/prompts";
import {
  enforceAuthenticatedAiQuota,
  enforceGuestScanRateLimit,
  GUEST_HOURLY_SCAN_LIMIT,
  USER_DAILY_AI_LIMIT,
} from "@/server/ai/rateLimit";
import { logAiUsage } from "@/server/ai/telemetry";
import { sanitizeServerError } from "@/server/security/sanitize-error";
import { uploadResumeFile } from "@/server/supabase/admin";
import {
  resumeDataInputSchema,
  type ResumeData,
  type ResumeSectionKey,
} from "@/types/resume";

export const runtime = "nodejs";
export const maxDuration = 60;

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
    overallScore: z.number().catch(72),
    keywordMatch: z.number().catch(70),
    atsFormatting: z.number().catch(80),
    quantifiedImpact: z.number().catch(68),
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

export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const formData = await request.formData();
    const uploaded = formData.get("file");
    const rawJd = formData.get("jobDescription");
    const jobDescription =
      typeof rawJd === "string" ? rawJd.trim().slice(0, 8000) : "";

    if (!(uploaded instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a resume PDF file." },
        { status: 400 }
      );
    }

    if (uploaded.size <= 0 || uploaded.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF file must be smaller than 5 MB." },
        { status: 400 }
      );
    }

    if (uploaded.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Only valid application/pdf files are accepted." },
        { status: 400 }
      );
    }

    const arrayBuffer = await uploaded.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);

    if (!isPdfMagicHeader(pdfBuffer)) {
      return NextResponse.json(
        {
          error:
            "Uploaded file does not have a valid PDF signature (%PDF-). Please export a standard PDF.",
        },
        { status: 400 }
      );
    }

    let userId: string | null = null;
    if (hasValidClerkPublishableKey() && Boolean(process.env.CLERK_SECRET_KEY)) {
      try {
        ({ userId } = await auth());
      } catch {
        userId = null;
      }
    }

    if (userId) {
      const quota = await enforceAuthenticatedAiQuota(userId);
      if (!quota.allowed) {
        return NextResponse.json(
          {
            error: `Daily AI limit reached (${USER_DAILY_AI_LIMIT} calls/day). Please try again tomorrow.`,
          },
          { status: 429 }
        );
      }
    } else {
      const rateLimit = await enforceGuestScanRateLimit(request);
      if (!rateLimit.allowed) {
        return NextResponse.json(
          {
            error: `Guest scan limit reached (${GUEST_HOURLY_SCAN_LIMIT} scans/hour). Sign in free for higher daily limits.`,
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(rateLimit.retryAfterSeconds),
            },
          }
        );
      }
    }

    const client = getGeminiClient();
    const prompt = [
      "Read the attached PDF resume thoroughly and perform two tasks:",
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
      contents: [
        {
          inlineData: {
            data: pdfBuffer.toString("base64"),
            mimeType: "application/pdf",
          },
        },
        prompt,
      ],
      config: {
        systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: geminiResponseSchema,
        temperature: 0.2,
      },
    });

    const rawText = aiResponse.text;
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "AI could not extract text from this PDF. Ensure it is not a blank or password-locked file.",
        },
        { status: 422 }
      );
    }

    const parsedJson = JSON.parse(rawText);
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
      jobDescription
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

    if (userId) {
      await logAiUsage({
        userId,
        feature: "parse_resume_pdf",
        latencyMs: Date.now() - startedAt,
        tokens: aiResponse.usageMetadata?.totalTokenCount ?? 0,
        status: "ok",
      });

      // Best-effort archive in private Supabase Storage bucket using UUID filename
      if (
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

    return NextResponse.json({
      parsedResume: normalizedResume,
      atsReport,
    });
  } catch (err) {
    const safeMessage = sanitizeServerError(
      err,
      "Unable to analyze your PDF right now. Ensure the PDF contains selectable text or clean formatting and try again."
    );
    return NextResponse.json({ error: safeMessage }, { status: 500 });
  }
}
