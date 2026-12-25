import {
  createSampleDraft,
  SAMPLE_LINKEDIN_DRAFT,
  SAMPLE_NAUKRI_DRAFT,
  validateProfileDraft,
  type ProfileReviewDraft,
} from "@/lib/profile-review";
import {
  applySectionValue,
  buildRuleSuggestions,
  parseSkillList,
  previewSuggestionDelta,
  PROFILE_SCORE_VERSION,
  scoreProfile,
} from "@/lib/profile-score";
import { PERSONA_SEEDS } from "@/types/resume";

function expectSumMatchesTotal(score: ReturnType<typeof scoreProfile>) {
  const sum = score.checks.reduce((acc, c) => acc + c.points, 0);
  if (score.totalScore !== null) {
    expect(score.totalScore).toBe(sum);
  }
  for (const area of score.areas) {
    const areaSum = area.checks.reduce((acc, c) => acc + c.points, 0);
    expect(area.earned).toBe(areaSum);
  }
}

describe("profile-score rules engine", () => {
  test("reproduces the exact LinkedIn 65 -> 80/100 example and breakdown deltas", () => {
    const base = scoreProfile(SAMPLE_LINKEDIN_DRAFT);
    expect(base.version).toBe(PROFILE_SCORE_VERSION);
    expect(base.checks).toHaveLength(20);
    expect(base.totalScore).toBe(65);
    expect(base.areas.map((a) => [a.label, a.earned, a.possible])).toEqual([
      ["Headline", 10, 20],
      ["About", 10, 20],
      ["Skills", 20, 20],
      ["Experience", 20, 30],
      ["Role focus", 5, 10],
    ]);
    expectSumMatchesTotal(base);

    const updated = applySectionValue(
      SAMPLE_LINKEDIN_DRAFT,
      "headline",
      "Frontend Developer | React"
    );
    const next = scoreProfile(updated);
    expect(next.totalScore).toBe(80);
    expect(next.areas.map((a) => [a.label, a.earned, a.possible])).toEqual([
      ["Headline", 20, 20],
      ["About", 10, 20],
      ["Skills", 20, 20],
      ["Experience", 20, 30],
      ["Role focus", 10, 10],
    ]);
    expectSumMatchesTotal(next);

    // Undo restores original score identically
    const undone = applySectionValue(updated, "headline", SAMPLE_LINKEDIN_DRAFT.headline);
    expect(scoreProfile(undone).totalScore).toBe(65);
  });

  test("scores Naukri sample with 20 checks and reflects top-3 key skills ordering", () => {
    const base = scoreProfile(SAMPLE_NAUKRI_DRAFT);
    expect(base.checks).toHaveLength(20);
    expect(base.totalScore).toBe(70);
    expectSumMatchesTotal(base);

    const suggestions = buildRuleSuggestions(SAMPLE_NAUKRI_DRAFT, base);
    const skillsFix = suggestions.find((s) => s.section === "skills");
    expect(skillsFix).toBeDefined();
    const delta = previewSuggestionDelta(SAMPLE_NAUKRI_DRAFT, base, skillsFix!);
    expect(delta.totalDelta).toBe(5);
    expect(delta.areaDeltas).toEqual([{ label: "Key skills", delta: 5 }]);
  });

  test("scores graduates using Projects without prior employment", () => {
    const grad: ProfileReviewDraft = {
      platform: "linkedin",
      targetRole: "Frontend Developer",
      headline: "Frontend Developer | React, TypeScript",
      about:
        "Frontend Developer who built a campus event booking app in React and TypeScript. Focused on accessible UI components.",
      skills: "React, TypeScript, Tailwind CSS, Jest",
      experience:
        "Project: Campus Booking App\nBuilt the seat reservation interface with React and TypeScript, reducing booking errors for student organizers.\nAutomated accessibility tests with Jest and cut regression bugs before launch.",
      useProjects: true,
      desiredRole: "",
      locationPreference: "",
      jobDescription: "",
      selectedResumeId: null,
      sectionStatus: {
        headline: "supplied",
        about: "supplied",
        skills: "supplied",
        experience: "supplied",
        preferences: "supplied",
      },
    };

    const result = scoreProfile(grad);
    expect(result.totalScore).toBe(100);
    expect(result.areas.find((a) => a.key === "experience")?.label).toBe("Projects");
    expectSumMatchesTotal(result);
  });

  test("career change: target role and job description alone never prove experience, saved resume can", () => {
    const careerChange: ProfileReviewDraft = {
      platform: "linkedin",
      targetRole: "Data Analyst",
      headline: "Data Analyst | SQL",
      about: "Transitioning into analytics with SQL training.",
      skills: "SQL, Excel, Power BI",
      experience:
        "Operations Coordinator — Retail Store\nScheduled shifts and managed store inventory using spreadsheets.",
      useProjects: false,
      desiredRole: "",
      locationPreference: "",
      jobDescription: "Hiring a Data Analyst skilled in SQL, Python, and Tableau.",
      selectedResumeId: null,
      sectionStatus: {
        headline: "supplied",
        about: "supplied",
        skills: "supplied",
        experience: "supplied",
        preferences: "supplied",
      },
    };

    const withoutResume = scoreProfile(careerChange);
    const roleCheck = withoutResume.checks.find((c) => c.id === "li-headline-role");
    expect(roleCheck?.passed).toBe(false);
    // JD keywords remain separate from the 0-100 rating
    expect(withoutResume.jobKeywordSuggestions).toEqual(
      expect.arrayContaining(["Python", "Tableau"])
    );

    const withResume = scoreProfile(careerChange, {
      confirmedResume: {
        ...PERSONA_SEEDS["fullstack-engineer"],
        personalInfo: {
          ...PERSONA_SEEDS["fullstack-engineer"].personalInfo,
          role: "Data Analyst",
        },
        experience: [
          {
            id: "e1",
            company: "Retail Co",
            role: "Data Analyst",
            location: "Remote",
            startDate: "2024",
            endDate: "Present",
            bullets: ["Built SQL reporting dashboards reducing reporting delays."],
          },
        ],
      },
    });
    expect(
      withResume.checks.find((c) => c.id === "li-headline-role")?.passed
    ).toBe(true);
    expect(withResume.totalScore).toBeGreaterThan(withoutResume.totalScore!);
  });

  test("distinguishes skipped sections (unrated, no total) from explicitly empty sections (0 points + writing prompt)", () => {
    const skippedDraft = createSampleDraft("linkedin");
    skippedDraft.sectionStatus.about = "skipped";
    const partial = scoreProfile(skippedDraft);
    expect(partial.isPartial).toBe(true);
    expect(partial.totalScore).toBeNull();
    const skippedAbout = partial.areas.find((a) => a.key === "about");
    expect(skippedAbout?.status).toBe("skipped");
    expect(skippedAbout?.earned).toBe(0);
    expect(skippedAbout?.writingPrompt).toBeUndefined();

    const emptyDraft = createSampleDraft("linkedin");
    emptyDraft.about = "";
    emptyDraft.sectionStatus.about = "empty";
    const confirmedEmpty = scoreProfile(emptyDraft);
    expect(confirmedEmpty.isPartial).toBe(false);
    expect(confirmedEmpty.totalScore).toBe(50); // 65 - 10 (about) - 5 (role in about)
    const emptyAbout = confirmedEmpty.areas.find((a) => a.key === "about");
    expect(emptyAbout?.status).toBe("empty");
    expect(emptyAbout?.earned).toBe(0);
    expect(emptyAbout?.writingPrompt).toBeTruthy();
    expectSumMatchesTotal(confirmedEmpty);
  });

  test("handles duplicate skills, explicit aliases, and punctuation-sensitive skills (C++, C#, .NET, C)", () => {
    const dupes = parseSkillList("React, ReactJS, TypeScript, ts");
    expect(dupes.unique).toHaveLength(2);
    expect(dupes.duplicates).toEqual(["ReactJS", "ts"]);

    const punctuated = parseSkillList("C++, C#, .NET, C");
    expect(punctuated.unique).toHaveLength(4);
    expect(punctuated.duplicates).toHaveLength(0);

    const draft: ProfileReviewDraft = {
      ...createSampleDraft("linkedin"),
      targetRole: "Backend Developer",
      headline: "Backend Developer | C++, C#, .NET",
      about: "Backend Developer building services with C++ and .NET for low-latency systems.",
      skills: "C++, C#, .NET, C",
      experience:
        "Backend Developer — Core Engine\nBuilt trading adapters in C++ and .NET, improving stability for enterprise clients.\nRefactored C# workers to cut manual handoffs.",
    };
    const score = scoreProfile(draft);
    expect(score.checks.find((c) => c.id === "li-skills-no-duplicates")?.passed).toBe(true);
    expect(score.checks.find((c) => c.id === "li-skills-backed")?.passed).toBe(true);
    expect(score.checks.find((c) => c.id === "li-headline-skill")?.passed).toBe(true);
    expectSumMatchesTotal(score);
  });

  test("supports qualitative outcomes, subjective evidence overrides, and unchanged-score wording edits", () => {
    const draft = applySectionValue(
      SAMPLE_LINKEDIN_DRAFT,
      "experience",
      "Frontend Developer — Checkout Web App\nBuilt the responsive multi-step checkout flow using React and TypeScript, reducing manual steps for support teams."
    );
    const withQualitative = scoreProfile(draft);
    const resultCheck = withQualitative.checks.find((c) => c.id === "li-exp-result");
    expect(resultCheck?.passed).toBe(true);
    expect(resultCheck?.matchedPhrase).toMatch(/reducing manual steps/i);

    // User can correct a subjective match
    const corrected = scoreProfile(draft, {
      evidenceConfirmations: { "li-exp-result": false },
    });
    expect(corrected.checks.find((c) => c.id === "li-exp-result")?.passed).toBe(false);
    expect(corrected.totalScore).toBe((withQualitative.totalScore ?? 0) - 5);

    // Minor wording polish keeps exact same score
    const polished = applySectionValue(
      SAMPLE_LINKEDIN_DRAFT,
      "headline",
      "Software developer building web apps"
    );
    expect(scoreProfile(polished).totalScore).toBe(
      scoreProfile(SAMPLE_LINKEDIN_DRAFT).totalScore
    );
  });

  test("validates schema rules and rejects URL-only submissions", () => {
    const urlDraft = {
      ...createSampleDraft("linkedin"),
      headline: "https://www.linkedin.com/in/example-user",
    };
    const res = validateProfileDraft(urlDraft);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.fieldErrors.headline).toMatch(/URL/i);
    }

    const emptyAll = {
      ...createSampleDraft("linkedin"),
      headline: "",
      about: "",
      skills: "",
      experience: "",
      sectionStatus: {
        headline: "skipped" as const,
        about: "skipped" as const,
        skills: "skipped" as const,
        experience: "skipped" as const,
        preferences: "skipped" as const,
      },
    };
    expect(validateProfileDraft(emptyAll).ok).toBe(false);
  });
});
