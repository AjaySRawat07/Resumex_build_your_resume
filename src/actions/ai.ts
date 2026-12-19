"use server";

import { auth } from "@clerk/nextjs/server";
import { prepareEdits, suggestionsFormat, suggestionsSchema, tailorPrompt } from "@/server/ai/tailoring";
import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import {
  blendHybridAtsScore,
  computeDeterministicAtsScore,
  type DeterministicAtsBreakdown,
} from "@/server/ai/ats-scorer";
import {
  buildAtsSemanticPrompt,
  buildBulletRewritePrompt,
  buildCoverLetterPrompt,
  buildSkillsPrompt,
  buildSummaryPrompt,
} from "@/server/ai/prompts";
import {
  buildQuantifyQuestionsPrompt,
  buildQuantifyWritePrompt,
  quantifyBulletOutputSchema,
  quantifyQuestionsOutputSchema,
  validateQuantifyRewrite,
  type QuantifyAnswerItem,
  type QuantifyQuestion,
} from "@/server/ai/quantify-it";
import {
  enforceAuthenticatedAiQuota,
  USER_DAILY_AI_LIMIT,
} from "@/server/ai/rateLimit";
import { sanitizeResumeForPrompt } from "@/server/ai/sanitize-prompt-data";
import { runStructuredGeminiJson } from "@/server/ai/structured-runner";
import { logAiUsage } from "@/server/ai/telemetry";
import { prisma } from "@/server/db/prisma";
import { resumeDataInputSchema, type ResumeData } from "@/types/resume";

// =============================================================================
// Zod Output Schemas
// =============================================================================

const atsSemanticOutputSchema = z.object({
  score: z.number().min(0).max(100),
  keywordScore: z.number().min(0).max(100),
  formattingScore: z.number().min(0).max(100),
  impactScore: z.number().min(0).max(100),
  matchedKeywords: z.array(z.string().max(80)).max(30),
  missingKeywords: z.array(z.string().max(80)).max(20),
  fixes: z
    .array(
      z.object({
        section: z.string().max(80),
        issue: z.string().max(300),
        suggestion: z.string().max(500),
      })
    )
    .max(10),
});

export interface AtsAnalysisResult {
  score: number;
  targeted?: boolean;
  deterministicScore?: number;
  semanticScore?: number;
  keywordScore: number;
  formattingScore: number;
  impactScore: number;
  breakdown?: DeterministicAtsBreakdown;
  matchedKeywords: string[];
  missingKeywords: string[];
  fixes: Array<{
    section: string;
    issue: string;
    suggestion: string;
  }>;
}

const enhanceBulletOutputSchema = z.object({
  rewrites: z
    .array(
      z.object({
        tone: z.enum(["impact", "concise", "leadership"]),
        text: z.string().min(4).max(800),
      })
    )
    .min(1)
    .max(3),
});

export type BulletRewriteOption = z.infer<
  typeof enhanceBulletOutputSchema
>["rewrites"][number];

const generateSummaryOutputSchema = z.object({
  summaries: z.array(z.string().min(10).max(1000)).min(1).max(2),
});

const suggestSkillsOutputSchema = z.object({
  groups: z
    .array(
      z.object({
        category: z.string().min(1).max(100),
        items: z.array(z.string().min(1).max(60)).max(12),
      })
    )
    .max(6),
});

export type SuggestedSkillGroup = z.infer<
  typeof suggestSkillsOutputSchema
>["groups"][number];

const coverLetterOutputSchema = z.object({
  subjectLine: z.string().min(4).max(200),
  greeting: z.string().min(2).max(120),
  paragraphs: z.array(z.string().min(20).max(1200)).min(2).max(4),
  closing: z.string().min(2).max(200),
});

export type GeneratedCoverLetter = z.infer<typeof coverLetterOutputSchema> & {
  fullText: string;
};

// =============================================================================
// Auth & Daily Quota Guard
// =============================================================================

async function requireAuthAndQuota(
  feature: string
): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "Sign in to run AI tools." };
  }

  const quota = await enforceAuthenticatedAiQuota(userId);
  if (!quota.allowed) {
    await logAiUsage({
      userId,
      feature,
      latencyMs: 0,
      tokens: 0,
      status: "rate_limited",
    });
    return {
      ok: false,
      error: `You've used all ${USER_DAILY_AI_LIMIT} free AI actions for today. Your quota resets automatically in 24 hours.`,
    };
  }

  return { ok: true, userId };
}

// =============================================================================
// Server AI Actions
// =============================================================================

/**
 * Hybrid ATS Matcher: computes a 100% reproducible deterministic ATS score
 * (stemming, synonyms, section completeness, quantified bullets, action verbs,
 * density, contact & formatting) and blends it 60/40 with Gemini semantic review.
 */
export async function analyzeAtsMatchAction(input: {
  resumeData: ResumeData;
  jobDescription: string;
}): Promise<
  { ok: true; data: AtsAnalysisResult } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota("analyze_ats_match");
  if (!guard.ok) return guard;

  const validatedInput = z
    .object({
      resumeData: resumeDataInputSchema,
      jobDescription: z
        .string()
        .trim()
        .min(10, "Paste a longer job description (at least 10 characters).")
        .max(50_000, "Job description must be at most 50,000 characters."),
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

  const deterministic = computeDeterministicAtsScore(
    validatedInput.data.resumeData,
    validatedInput.data.jobDescription
  );

  const promptSafeResume = sanitizeResumeForPrompt(
    validatedInput.data.resumeData
  );
  const prompt = buildAtsSemanticPrompt({
    promptSafeResumeJson: JSON.stringify(promptSafeResume),
    jobDescription: validatedInput.data.jobDescription,
  });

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

  const semanticResult = await runStructuredGeminiJson({
    userId: guard.userId,
    feature: "analyze_ats_match",
    prompt,
    responseSchema,
    zodSchema: atsSemanticOutputSchema,
    temperature: 0.2,
  });

  if (!semanticResult.ok) {
    return { ok: true, data: { ...deterministic, deterministicScore: deterministic.score } };
  }

  const hybrid = blendHybridAtsScore(deterministic, semanticResult.data);
  return { ok: true, data: hybrid };
}

export async function enhanceBulletAction(input: {
  bullet: string;
  role: string;
  jobDescription?: string;
}): Promise<
  { ok: true; rewrites: BulletRewriteOption[] } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota("enhance_bullet");
  if (!guard.ok) return guard;

  const validated = z
    .object({
      bullet: z
        .string()
        .trim()
        .min(4, "Provide a bullet point to enhance.")
        .max(1000, "Bullet point must be under 1,000 characters."),
      role: z.string().trim().min(1).max(160),
      jobDescription: z.string().max(50_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return {
      ok: false,
      error: validated.error.issues[0]?.message ?? "Invalid bullet input.",
    };
  }

  const prompt = buildBulletRewritePrompt({
    bullet: validated.data.bullet,
    role: validated.data.role,
    jobDescription: validated.data.jobDescription,
  });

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

  const result = await runStructuredGeminiJson({
    userId: guard.userId,
    feature: "enhance_bullet",
    prompt,
    responseSchema,
    zodSchema: enhanceBulletOutputSchema,
    temperature: 0.3,
  });

  if (!result.ok) return result;
  return { ok: true, rewrites: result.data.rewrites };
}

export async function generateSummaryAction(input: {
  resumeData: ResumeData;
  targetRole: string;
  jobDescription?: string;
}): Promise<{ ok: true; summaries: string[] } | { ok: false; error: string }> {
  const guard = await requireAuthAndQuota("generate_summary");
  if (!guard.ok) return guard;

  const validated = z
    .object({
      resumeData: resumeDataInputSchema,
      targetRole: z.string().trim().min(1).max(160),
      jobDescription: z.string().max(50_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return { ok: false, error: "Invalid summary generation input." };
  }

  const promptSafeResume = sanitizeResumeForPrompt(validated.data.resumeData);
  const prompt = buildSummaryPrompt({
    promptSafeResumeJson: JSON.stringify(promptSafeResume),
    targetRole: validated.data.targetRole,
    jobDescription: validated.data.jobDescription,
  });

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

  const result = await runStructuredGeminiJson({
    userId: guard.userId,
    feature: "generate_summary",
    prompt,
    responseSchema,
    zodSchema: generateSummaryOutputSchema,
    temperature: 0.35,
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
  const guard = await requireAuthAndQuota("suggest_skills");
  if (!guard.ok) return guard;

  const validated = z
    .object({
      resumeData: resumeDataInputSchema,
      targetRole: z.string().trim().min(1).max(160),
      jobDescription: z.string().max(50_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return { ok: false, error: "Invalid skill suggestion input." };
  }

  const promptSafeResume = sanitizeResumeForPrompt(validated.data.resumeData);
  const prompt = buildSkillsPrompt({
    skillsJson: JSON.stringify(promptSafeResume.skills),
    targetRole: validated.data.targetRole,
    jobDescription: validated.data.jobDescription,
  });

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

  const result = await runStructuredGeminiJson({
    userId: guard.userId,
    feature: "suggest_skills",
    prompt,
    responseSchema,
    zodSchema: suggestSkillsOutputSchema,
    temperature: 0.25,
  });

  if (!result.ok) return result;
  return { ok: true, groups: result.data.groups };
}

export async function generateCoverLetterAction(input: {
  resumeId: string;
}): Promise<
  { ok: true; coverLetter: GeneratedCoverLetter } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota("generate_cover_letter");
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
  const prompt = buildCoverLetterPrompt({
    promptSafeResumeJson: JSON.stringify(promptSafeResume),
    companyName: resume.companyName || "the hiring team",
    targetRole: resume.targetRole || resume.title,
    jobDescription: resume.jobDescription || undefined,
  });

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

  const result = await runStructuredGeminiJson({
    userId: guard.userId,
    feature: "generate_cover_letter",
    prompt,
    responseSchema,
    zodSchema: coverLetterOutputSchema,
    temperature: 0.4,
  });

  if (!result.ok) return result;

  const fullText = [
    result.data.greeting,
    "",
    ...result.data.paragraphs.flatMap((p) => [p, ""]),
    result.data.closing,
  ]
    .join("\n")
    .trim();

  return {
    ok: true,
    coverLetter: {
      ...result.data,
      fullText,
    },
  };
}

export async function askQuantifyQuestionsAction(input: {
  bullet: string;
  role: string;
  jobDescription?: string;
}): Promise<
  { ok: true; questions: QuantifyQuestion[] } | { ok: false; error: string }
> {
  const guard = await requireAuthAndQuota("quantify_questions");
  if (!guard.ok) return guard;

  const validated = z
    .object({
      bullet: z.string().trim().min(4).max(1000),
      role: z.string().trim().min(1).max(160),
      jobDescription: z.string().max(50_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return {
      ok: false,
      error: "Write a bullet first before starting Quantify-It.",
    };
  }

  const prompt = buildQuantifyQuestionsPrompt(validated.data);
  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            dimension: { type: Type.STRING },
            prompt: { type: Type.STRING },
            placeholder: { type: Type.STRING },
          },
          required: ["id", "dimension", "prompt", "placeholder"],
        },
      },
    },
    required: ["questions"],
  };

  const result = await runStructuredGeminiJson({
    userId: guard.userId,
    feature: "quantify_questions",
    prompt,
    responseSchema,
    zodSchema: quantifyQuestionsOutputSchema,
    temperature: 0.3,
  });

  if (!result.ok) return result;
  return { ok: true, questions: result.data.questions };
}

export async function writeQuantifiedBulletAction(input: {
  bullet: string;
  role: string;
  answers: QuantifyAnswerItem[];
  jobDescription?: string;
}): Promise<{ ok: true; bullet: string } | { ok: false; error: string }> {
  const guard = await requireAuthAndQuota("quantify_write");
  if (!guard.ok) return guard;

  const validated = z
    .object({
      bullet: z.string().trim().min(4).max(1000),
      role: z.string().trim().min(1).max(160),
      answers: z
        .array(
          z.object({
            questionId: z.string().trim().min(1).max(40),
            dimension: z.enum(["scale", "before_after", "tools", "result"]),
            question: z.string().trim().min(1).max(200),
            answer: z.string().max(300),
          })
        )
        .min(1)
        .max(4),
      jobDescription: z.string().max(50_000).optional(),
    })
    .safeParse(input);

  if (!validated.success) {
    return { ok: false, error: "Invalid Quantify-It answers provided." };
  }

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      bullet: { type: Type.STRING },
    },
    required: ["bullet"],
  };

  const invokeAndValidate = async (forbiddenNumbersHint?: readonly string[]) => {
    const prompt = buildQuantifyWritePrompt({
      bullet: validated.data.bullet,
      role: validated.data.role,
      answers: validated.data.answers,
      jobDescription: validated.data.jobDescription,
      forbiddenNumbersHint,
    });

    const result = await runStructuredGeminiJson({
      userId: guard.userId,
      feature: "quantify_write",
      prompt,
      responseSchema,
      zodSchema: quantifyBulletOutputSchema,
      temperature: 0.25,
    });

    if (!result.ok) {
      return { ok: false as const, transportError: result.error };
    }

    const cleanBullet = result.data.bullet.replace(/^[-•*]\s*/, "").trim();
    const check = validateQuantifyRewrite({
      originalBullet: validated.data.bullet,
      answers: validated.data.answers,
      rewrittenBullet: cleanBullet,
    });

    return {
      ok: true as const,
      bullet: cleanBullet,
      check,
    };
  };

  const firstAttempt = await invokeAndValidate();
  if (!firstAttempt.ok) {
    return { ok: false, error: firstAttempt.transportError };
  }
  if (firstAttempt.check.valid) {
    return { ok: true, bullet: firstAttempt.bullet };
  }

  // One bounded repair retry telling Gemini exact unverified numbers to strip
  const secondAttempt = await invokeAndValidate(
    firstAttempt.check.inventedNumbers
  );
  if (!secondAttempt.ok) {
    return { ok: false, error: secondAttempt.transportError };
  }
  if (secondAttempt.check.valid) {
    return { ok: true, bullet: secondAttempt.bullet };
  }

  return {
    ok: false,
    error:
      secondAttempt.check.reason ||
      "Rejected AI draft because it included unverified numbers. Try adding your real metrics or click Retry.",
  };
}

export async function proposeTailoringAction(input: {
  resumeData: ResumeData;
  jobDescription: string;
}) {
  const checked = z
    .object({
      resumeData: resumeDataInputSchema,
      jobDescription: z.string().trim().min(10).max(50000),
    })
    .safeParse(input);
  if (!checked.success)
    return {
      ok: false as const,
      error:
        "Check your resume and enter at least 10 characters of the job description.",
    };
  const guard = await requireAuthAndQuota("tailor_resume");
  if (!guard.ok) return guard;
  const { resumeData, jobDescription } = checked.data;
  const result = await runStructuredGeminiJson({
    userId: guard.userId,
    feature: "tailor_resume",
    prompt: tailorPrompt(resumeData, jobDescription),
    responseSchema: suggestionsFormat,
    zodSchema: suggestionsSchema,
    temperature: 0.2,
  });
  return {
    ok: true as const,
    offline: !result.ok,
    edits: prepareEdits(
      resumeData,
      jobDescription,
      result.ok ? result.data.edits : []
    ),
  };
}
