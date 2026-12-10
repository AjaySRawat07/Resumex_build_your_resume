/**
 * @jest-environment node
 */

import {
  blendHybridAtsScore,
  computeDeterministicAtsScore,
  simpleStem,
} from "@/server/ai/ats-scorer";
import { PERSONA_SEEDS, type ResumeData } from "@/types/resume";

describe("computeDeterministicAtsScore", () => {
  const sampleJd =
    "Hiring a Full-Stack Engineer skilled in TS, React.js, NextJS, Postgres, FastAPI, automated e2e Playwright tests, CI/CD with GitHub Actions, Docker, and Kubernetes.";

  it("is 100% deterministic across repeated invocations on the same input", () => {
    const resume = PERSONA_SEEDS["fullstack-engineer"];
    const run1 = computeDeterministicAtsScore(resume, sampleJd);
    const run2 = computeDeterministicAtsScore(resume, sampleJd);

    expect(run1).toEqual(run2);
    expect(run1.score).toBeGreaterThanOrEqual(70);
    expect(run1.score).toBeLessThanOrEqual(100);
  });

  it("matches technical synonyms and stemmed variants accurately", () => {
    const resume = PERSONA_SEEDS["fullstack-engineer"];
    const result = computeDeterministicAtsScore(resume, sampleJd);

    expect(result.matchedKeywords).toEqual(
      expect.arrayContaining([
        "TypeScript",
        "React",
        "Next.js",
        "PostgreSQL",
        "FastAPI",
        "Playwright",
        "CI/CD",
        "Docker",
      ])
    );
    expect(result.missingKeywords).toContain("Kubernetes");
    expect(simpleStem("deployments")).toBe("deploy");
    expect(simpleStem("optimized")).toBe("optimiz");
  });

  it("penalizes weak passive bullets, missing metrics, missing sections, and incomplete contact info", () => {
    const weakResume: ResumeData = {
      personalInfo: {
        fullName: "Test User",
        role: "",
        email: "invalid-email",
        phone: "",
        location: "",
        linkedin: "",
        github: "",
        portfolio: "",
      },
      summary: "Short.",
      experience: [
        {
          id: "e1",
          company: "Acme Corp",
          role: "Developer",
          location: "",
          startDate: "",
          endDate: "",
          bullets: [
            "Worked on web pages and helped with bugs.",
            "Responsible for maintaining code and assisted with deploys.",
          ],
        },
      ],
      projects: [],
      education: [],
      skills: [{ id: "s1", category: "General", items: ["HTML"] }],
      sectionOrder: ["summary", "experience", "projects", "skills", "education"],
    };

    const result = computeDeterministicAtsScore(weakResume, sampleJd);
    expect(result.score).toBeLessThan(40);
    expect(result.breakdown.quantifiedBullets).toBe(0);
    expect(result.breakdown.actionVerbs).toBe(0);
    expect(result.breakdown.contactInfo).toBeLessThan(50);
    expect(result.fixes.length).toBeGreaterThanOrEqual(3);
  });

  it("blends deterministic (60%) and Gemini semantic (40%) scores cleanly", () => {
    const deterministic = computeDeterministicAtsScore(
      PERSONA_SEEDS["fullstack-engineer"],
      sampleJd
    );

    const hybrid = blendHybridAtsScore(deterministic, {
      score: 90,
      keywordScore: 88,
      formattingScore: 95,
      impactScore: 85,
      matchedKeywords: ["TypeScript", "System Design"],
      missingKeywords: ["Kubernetes", "Redis"],
      fixes: [
        {
          section: "Experience",
          issue: "Add container orchestration context",
          suggestion: "Highlight Kubernetes experience only if applicable.",
        },
      ],
    });

    expect(hybrid.score).toBe(Math.round(deterministic.score * 0.6 + 90 * 0.4));
    expect(hybrid.deterministicScore).toBe(deterministic.score);
    expect(hybrid.semanticScore).toBe(90);
    expect(hybrid.missingKeywords).toContain("Kubernetes");
    expect(hybrid.missingKeywords).not.toContain("TypeScript");
  });
});
