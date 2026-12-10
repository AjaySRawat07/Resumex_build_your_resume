"use server";

import { auth } from "@clerk/nextjs/server";
import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import { AI_MODEL, getGeminiClient } from "@/server/ai/client";
import {
  enforceAuthenticatedAiQuota,
  USER_DAILY_AI_LIMIT,
} from "@/server/ai/rateLimit";
import { sanitizeResumeForPrompt } from "@/server/ai/sanitize-prompt-data";
import { prisma } from "@/server/db/prisma";
import { resumeDataInputSchema, type ResumeData } from "@/types/resume";

// =============================================================================
// Zod Output Schemas
// =============================================================================

const atsAnalysisOutputSchema = z.object({
  score: z.number().min(0).max(100),
  keywordScore: z.number().min(0).max(100),
  formattingScore: z.number().min(0).max(100),
  impactScore: z.number().min(0).max(100),
  matchedKeywords: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  fixes: z.array(
    z.object({
      section: z.string(),
      issue: z.string(),
      suggestion: z.string(),
    })
  ),
});

export type AtsAnalysisResult = z.infer<typeof atsAnalysisOutputSchema>;

const enhanceBulletOutputSchema = z.object({
  rewrites: z
    .array(
      z.object({
        tone: z.enum(["impact", "concise", "leadership"]),
        text: z.string(),
      })
    )
    .min(1)
    .max(3),
});

export type BulletRewriteOption = z.infer<
  typeof enhanceBulletOutputSchema
>["rewrites"][number];

const generateSummaryOutputSchema = z.object({
  summaries: z.array(z.string()).min(1).max(2),
});

const suggestSkillsOutputSchema = z.object({
  groups: z.array(
    z.object({
      category: z.string(),
      items: z.array(z.string()),
    })
  ),
});

export type SuggestedSkillGroup = z.infer<
  typeof suggestSkillsOutputSchema
>["groups"][number];

const coverLetterOutputSchema = z.object({
  subjectLine: z.string(),
  greeting: z.string(),
  paragraphs: z.array(z.string()).min(2).max(4),
  closing: z.string(),
});

export type GeneratedCoverLetter = z.infer<typeof coverLetterOutputSchema> & {
  fullText: string;
};

// =============================================================================
// Quota & Usage Logging Guard
// =============================================================================

async function requireAuthAndQuota(): Promise<
  { ok: true; userId: string } | { ok: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "Please sign in to run AI tools." };
  }

  const quota = await enforceAuthenticatedAiQuota(userId);
  if (!quota.allowed) {
    return {
      ok: false,
      error: `Daily AI quota reached (${USER_DAILY_AI_LIMIT} calls per 24 hours). Please try again tomorrow.`,
    };
  }

  return { ok: true, userId };
}

async function logAiUsage(userId: string, action: string, tokens: number) {
  try {
    await prisma.aiUsageLog.create({
      data: {
        userId,
        action,
        tokens: Math.max(0, tokens),
      },
    });
  } catch {
    // Do not fail user response if telemetry write encounters a transient issue
  }
}

async function generateStructuredJson<T>(params: {
  userId: string;
  action: string;
  prompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
}): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: AI_MODEL,
      contents: params.prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: params.responseSchema,
        temperature: 0.35,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return { ok: false, error: "AI returned an empty response. Please retry." };
    }

    const parsedJson = JSON.parse(rawText) as unknown;
    const validated = params.zodSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        error: "AI response failed schema validation. Please retry.",
      };
    }

    const tokens = response.usageMetadata?.totalTokenCount ?? 0;
    await logAiUsage(params.userId, params.action, tokens);

    return { ok: true, data: validated.data };
  } catch {
    return {
      ok: false,
      error:
        "AI service could not complete this request right now. Check your Gemini key configuration or try again shortly.",
    };
  }
}

// =============================================================================
// Server AI Actions
// =============================================================================

export async function analyzeAtsMatchAction(input: {
  resumeData: ResumeData;
  jobDescription: string;
}): Promise<
  { ok: true; data: AtsAnalysisResult } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota();
  if (!guard.ok) return guard;

  const validatedInput = z
    .object({
      resumeData: resumeDataInputSchema,
      jobDescription: z
        .string()
        .trim()
        .min(10, "Paste a longer job description.")
        .max(10_000, "Job description must be under 10,000 characters."),
    })
    .safeParse(input);

  if (!validatedInput.success) {
    return {
      ok: false,
      error:
        validatedInput.error.issues[0]?.message ??
        "Invalid ATS analysis input.",
    };
  }

  const promptSafeResume = sanitizeResumeForPrompt(validatedInput.data.resumeData);

  const prompt = [
    "You are an expert ATS (Applicant Tracking System) technical recruiter.",
    "Evaluate the candidate's JSON resume strictly against the target job description.",
    "Score accurately on 0-100 scales: overall score, keywordScore, formattingScore, and impactScore.",
    "List concrete matchedKeywords present in both, high-value missingKeywords from the JD absent from the resume (max 8), and 3-4 actionable fixes with exact section, issue, and concrete suggestion.",
    "",
    `TARGET JOB DESCRIPTION:\n${validatedInput.data.jobDescription}`,
    "",
    `CANDIDATE RESUME JSON:\n${JSON.stringify(promptSafeResume)}`,
  ].join("\n");

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.INTEGER },
      keywordScore: { type: Type.INTEGER },
      formattingScore: { type: Type.INTEGER },
      impactScore: { type: Type.INTEGER },
      matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
      fixes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            section: { type: Type.STRING },
            issue: { type: Type.STRING },
            suggestion: { type: Type.STRING },
          },
          required: ["section", "issue", "suggestion"],
        },
      },
    },
    required: [
      "score",
      "keywordScore",
      "formattingScore",
      "impactScore",
      "matchedKeywords",
      "missingKeywords",
      "fixes",
    ],
  };

  return generateStructuredJson({
    userId: guard.userId,
    action: "analyze_ats_match",
    prompt,
    responseSchema,
    zodSchema: atsAnalysisOutputSchema,
  });
}

export async function enhanceBulletAction(input: {
  bullet: string;
  role: string;
  jobDescription?: string;
}): Promise<
  { ok: true; rewrites: BulletRewriteOption[] } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota();
  if (!guard.ok) return guard;

  const validated = z
    .object({
      bullet: z
        .string()
        .trim()
        .min(4, "Provide a bullet point to enhance.")
        .max(1000, "Bullet point must be under 1,000 characters."),
      role: z.string().trim().min(1).max(160),
      jobDescription: z.string().max(10_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return {
      ok: false,
      error: validated.error.issues[0]?.message ?? "Invalid bullet input.",
    };
  }

  const prompt = [
    "You are an executive resume writer specializing in Google XYZ / STAR impact bullets.",
    "Rewrite the bullet below into exactly 3 distinct options with tones: 'impact', 'concise', and 'leadership'.",
    "STRICT RULE: Never invent fake metrics or percentages. Keep any real numbers from the original bullet, and if numeric metrics are absent, insert clean bracketed placeholders like [X%] or [N] where the candidate should fill their metric.",
    `Target Role: ${validated.data.role}`,
    validated.data.jobDescription
      ? `Target Job Description Context: ${validated.data.jobDescription.slice(0, 1200)}`
      : "",
    `Original Bullet: ${validated.data.bullet}`,
  ]
    .filter(Boolean)
    .join("\n");

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      rewrites: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            tone: {
              type: Type.STRING,
              enum: ["impact", "concise", "leadership"],
            },
            text: { type: Type.STRING },
          },
          required: ["tone", "text"],
        },
      },
    },
    required: ["rewrites"],
  };

  const result = await generateStructuredJson({
    userId: guard.userId,
    action: "enhance_bullet",
    prompt,
    responseSchema,
    zodSchema: enhanceBulletOutputSchema,
  });

  if (!result.ok) return result;
  return { ok: true, rewrites: result.data.rewrites };
}

export async function generateSummaryAction(input: {
  resumeData: ResumeData;
  targetRole: string;
  jobDescription?: string;
}): Promise<{ ok: true; summaries: string[] } | { ok: false; error: string }> {
  const guard = await requireAuthAndQuota();
  if (!guard.ok) return guard;

  const validated = z
    .object({
      resumeData: resumeDataInputSchema,
      targetRole: z.string().trim().min(1).max(160),
      jobDescription: z.string().max(10_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return { ok: false, error: "Invalid summary generation input." };
  }

  const promptSafeResume = sanitizeResumeForPrompt(validated.data.resumeData);

  const prompt = [
    "Write exactly 2 concise, ATS-friendly professional resume summaries (2–3 sentences each, under 55 words each).",
    "Ground summaries strictly in the candidate's actual experience, projects, and skills—do not fabricate companies or degrees.",
    `Target Role: ${validated.data.targetRole}`,
    validated.data.jobDescription
      ? `Target Job Description: ${validated.data.jobDescription.slice(0, 1200)}`
      : "",
    `Resume Data: ${JSON.stringify(promptSafeResume)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      summaries: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
    },
    required: ["summaries"],
  };

  const result = await generateStructuredJson({
    userId: guard.userId,
    action: "generate_summary",
    prompt,
    responseSchema,
    zodSchema: generateSummaryOutputSchema,
  });

  if (!result.ok) return result;
  return { ok: true, summaries: result.data.summaries };
}

export async function suggestSkillsAction(input: {
  resumeData: ResumeData;
  targetRole: string;
  jobDescription?: string;
}): Promise<
  { ok: true; groups: SuggestedSkillGroup[] } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota();
  if (!guard.ok) return guard;

  const validated = z
    .object({
      resumeData: resumeDataInputSchema,
      targetRole: z.string().trim().min(1).max(160),
      jobDescription: z.string().max(10_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return { ok: false, error: "Invalid skill suggestion input." };
  }

  const promptSafeResume = sanitizeResumeForPrompt(validated.data.resumeData);

  const prompt = [
    "Suggest missing, high-value, role-relevant technical and domain skills not already listed in the candidate's resume.",
    "Group them cleanly into 2-4 concise categories (3-5 skills per category).",
    `Target Role: ${validated.data.targetRole}`,
    validated.data.jobDescription
      ? `Target Job Description: ${validated.data.jobDescription.slice(0, 1200)}`
      : "",
    `Existing Skills: ${JSON.stringify(promptSafeResume.skills)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      groups: {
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
    required: ["groups"],
  };

  const result = await generateStructuredJson({
    userId: guard.userId,
    action: "suggest_skills",
    prompt,
    responseSchema,
    zodSchema: suggestSkillsOutputSchema,
  });

  if (!result.ok) return result;
  return { ok: true, groups: result.data.groups };
}

export async function generateCoverLetterAction(input: {
  resumeId: string;
}): Promise<
  { ok: true; coverLetter: GeneratedCoverLetter } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota();
  if (!guard.ok) return guard;

  const validated = z
    .object({ resumeId: z.string().trim().min(1).max(80) })
    .safeParse(input);

  if (!validated.success) {
    return { ok: false, error: "Invalid resume reference." };
  }

  const resume = await prisma.resume.findFirst({
    where: { id: validated.data.resumeId, userId: guard.userId },
    select: {
      title: true,
      companyName: true,
      targetRole: true,
      jobDescription: true,
      content: true,
    },
  });

  if (!resume) {
    return { ok: false, error: "Resume not found or access denied." };
  }

  const promptSafeResume = sanitizeResumeForPrompt(resume.content);

  const prompt = [
    "Write a crisp, high-impact, tailored cover letter grounded strictly in the candidate's real resume achievements and the target job description.",
    "Return 3 cohesive body paragraphs (concise, natural human tone, quantified outcomes from the resume, zero cliché filler).",
    `Target Company: ${resume.companyName || "the hiring team"}`,
    `Target Role: ${resume.targetRole || resume.title}`,
    resume.jobDescription
      ? `Target Job Description:\n${resume.jobDescription.slice(0, 1800)}`
      : "",
    `Candidate Resume JSON:\n${JSON.stringify(promptSafeResume)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      subjectLine: { type: Type.STRING },
      greeting: { type: Type.STRING },
      paragraphs: { type: Type.ARRAY, items: { type: Type.STRING } },
      closing: { type: Type.STRING },
    },
    required: ["subjectLine", "greeting", "paragraphs", "closing"],
  };

  const result = await generateStructuredJson({
    userId: guard.userId,
    action: "generate_cover_letter",
    prompt,
    responseSchema,
    zodSchema: coverLetterOutputSchema,
  });

  if (!result.ok) return result;

  const fullText = [
    result.data.greeting,
    "",
    ...result.data.paragraphs.flatMap((p) => [p, ""]),
    result.data.closing,
  ].join("\n");

  return {
    ok: true,
    coverLetter: {
      ...result.data,
      fullText,
    },
  };
}
