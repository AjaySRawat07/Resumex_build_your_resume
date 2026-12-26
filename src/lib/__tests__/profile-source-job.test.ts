/** @jest-environment node */
import {
  evaluateJobCoverage,
  extractDeterministicJobRequirements,
  findSupportingPhrase,
  verifyJobRequirements,
} from "@/lib/profile-job";
import { SAMPLE_LINKEDIN_DRAFT } from "@/lib/profile-review";
import { scoreProfile } from "@/lib/profile-score";
import {
  buildDraftFromSnapshots,
  compareProfileHandles,
  mergeSectionExcerpts,
  validateProfileUrl,
  type SnapshotUploadItem,
} from "@/lib/profile-source";
import {
  compareAuthorisedLinkedInUrl,
  consumeLinkedInOAuthState,
  issueLinkedInOAuthState,
  resetLinkedInOAuthStatesForTest,
} from "@/server/security/profile-oauth";
import { PERSONA_SEEDS } from "@/types/resume";

describe("validateProfileUrl and handle comparison (9A / 9B)", () => {
  test("canonicalizes valid LinkedIn member URLs and strips tracking params", () => {
    const res = validateProfileUrl(
      "linkedin",
      "https://in.linkedin.com/in/Sample-Dev_01/?utm_source=share#about"
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.canonicalUrl).toBe("https://www.linkedin.com/in/sample-dev_01");
      expect(res.handle).toBe("sample-dev_01");
      expect(res.referenceOnly).toBe(false);
    }
  });

  test.each([
    ["http non-https", "http://www.linkedin.com/in/sample-dev"],
    ["lookalike host", "https://linkedin.com.evil.example/in/sample-dev"],
    ["credentials", "https://user:pass@www.linkedin.com/in/sample-dev"],
    ["custom port", "https://www.linkedin.com:8443/in/sample-dev"],
    ["company page", "https://www.linkedin.com/company/openai"],
    ["jobs page", "https://www.linkedin.com/jobs/view/12345"],
    ["redirect path", "https://www.linkedin.com/redir/redirect?url=https://evil.example"],
  ])("rejects invalid LinkedIn URL (%s)", (_label, url) => {
    const res = validateProfileUrl("linkedin", url);
    expect(res.ok).toBe(false);
  });

  test("treats Naukri links as reference-only and notes generic dashboard URLs", () => {
    const dash = validateProfileUrl("naukri", "https://www.naukri.com/mnjuser/homepage?id=1");
    expect(dash.ok).toBe(true);
    if (dash.ok) {
      expect(dash.referenceOnly).toBe(true);
      expect(dash.note).toMatch(/cannot identify an individual/i);
    }

    const badHost = validateProfileUrl("naukri", "https://naukri.com.evil.example/profile");
    expect(badHost.ok).toBe(false);
  });

  test("compares handles locally without producing an account-matched status", () => {
    expect(compareProfileHandles("sample-dev", "Sample-Dev")).toBe("matches");
    expect(compareProfileHandles("sample-dev", "other-person")).toBe("mismatch");
    expect(compareProfileHandles("sample-dev", null)).toBe("unconfirmed");
  });
});

describe("OAuth state binding and replay protection (9B)", () => {
  beforeEach(() => resetLinkedInOAuthStatesForTest());

  test("binds state to user session, blocks replay, user mismatch, and expiry", () => {
    const now = 1_700_000_000_000;
    const state = issueLinkedInOAuthState({
      userId: "user_1",
      canonicalProfileUrl: "https://www.linkedin.com/in/sample-dev",
      now,
    });

    // Different user rejected
    expect(
      consumeLinkedInOAuthState({ state, userId: "user_2", now: now + 1000 })
    ).toEqual({ ok: false, reason: "user_mismatch" });

    // Valid user consumes once
    expect(
      consumeLinkedInOAuthState({ state, userId: "user_1", now: now + 1000 })
    ).toEqual({
      ok: true,
      canonicalProfileUrl: "https://www.linkedin.com/in/sample-dev",
    });

    // Replay rejected
    expect(
      consumeLinkedInOAuthState({ state, userId: "user_1", now: now + 2000 })
    ).toEqual({ ok: false, reason: "replayed" });

    // Expired state rejected
    const expiredState = issueLinkedInOAuthState({
      userId: "user_1",
      canonicalProfileUrl: "https://www.linkedin.com/in/sample-dev",
      now,
    });
    expect(
      consumeLinkedInOAuthState({
        state: expiredState,
        userId: "user_1",
        now: now + 15 * 60 * 1000,
      })
    ).toEqual({ ok: false, reason: "expired" });

    expect(
      compareAuthorisedLinkedInUrl(
        "https://www.linkedin.com/in/sample-dev",
        "https://www.linkedin.com/in/sample-dev/"
      )
    ).toBe("account_matched");
    expect(
      compareAuthorisedLinkedInUrl(
        "https://www.linkedin.com/in/sample-dev",
        "https://www.linkedin.com/in/someone-else"
      )
    ).toBe("mismatch");
    expect(
      compareAuthorisedLinkedInUrl("https://www.linkedin.com/in/sample-dev", null)
    ).toBe("unavailable");
  });
});

describe("snapshot merging, deduplication, and partial scoring (9C / 9D)", () => {
  test("deduplicates overlapping captures and keeps cropped/unclear/conflicting sections skipped", () => {
    const merged = mergeSectionExcerpts([
      {
        id: "1",
        sourceId: "s1",
        sourceLabel: "Shot 1",
        section: "about",
        text: "Frontend Developer focused on building",
        quality: "partial",
      },
      {
        id: "2",
        sourceId: "s2",
        sourceLabel: "Shot 2",
        section: "about",
        text: "Frontend Developer focused on building checkout flows in React.",
        quality: "clear",
      },
    ]);
    expect(merged.uniqueExcerpts).toHaveLength(1);
    expect(merged.mergedText).toBe(
      "Frontend Developer focused on building checkout flows in React."
    );
    expect(merged.hasUncertainQuality).toBe(false);

    // Header-only snapshot leaves unseen sections skipped -> partial score with totalScore = null
    const snap: SnapshotUploadItem = {
      id: "s1",
      label: "Screenshot 1",
      previewUrl: "",
      file: new File([""], "a.png", { type: "image/png" }),
      status: "done",
      imageKind: "profile",
      visibleHandle: "sample-dev",
      excerpts: [
        {
          id: "e1",
          sourceId: "s1",
          sourceLabel: "Screenshot 1",
          section: "headline",
          text: "Software developer",
          quality: "clear",
        },
        {
          id: "e2",
          sourceId: "s1",
          sourceLabel: "Screenshot 1",
          section: "about",
          text: "Frontend Developer focused on building",
          quality: "partial",
        },
      ],
    };

    const built = buildDraftFromSnapshots({
      platform: "linkedin",
      targetRole: "Frontend Developer",
      jobDescription: "",
      selectedResumeId: null,
      snapshots: [snap],
    });
    expect(built.draft.sectionStatus.headline).toBe("supplied");
    // Partial/cropped About stays skipped until user confirms
    expect(built.draft.sectionStatus.about).toBe("skipped");
    expect(built.draft.sectionStatus.experience).toBe("skipped");

    const partialScore = scoreProfile(built.draft);
    expect(partialScore.isPartial).toBe(true);
    expect(partialScore.totalScore).toBeNull();
    // Role focus depends on unseen About & Experience -> unrated/skipped
    expect(partialScore.areas.find((a) => a.key === "roleFocus")?.status).toBe(
      "skipped"
    );
  });
});

describe("job requirements verification and coverage (Task B / 9D)", () => {
  const posting =
    "Required skills include React or Vue, TypeScript and accessibility testing. GraphQL is a plus.";

  test("verifies contiguous quotes, handles React or Vue as one group, and keeps C/C++/C# distinct", () => {
    const verified = verifyJobRequirements({
      jobDescription:
        `${posting} Experience with C, C++, and C# is preferred.`,
      rawRequirements: [
        {
          label: "React or Vue",
          priority: "required",
          quote: "React or Vue",
          alternatives: ["React", "Vue"],
        },
        {
          label: "TypeScript",
          priority: "required",
          quote: "TypeScript",
          alternatives: ["TypeScript"],
        },
        {
          label: "Accessibility testing",
          priority: "required",
          quote: "accessibility testing",
          alternatives: ["accessibility testing"],
        },
        {
          label: "GraphQL",
          priority: "preferred",
          quote: "GraphQL is a plus",
          alternatives: ["GraphQL"],
        },
        {
          label: "Hallucinated Kubernetes",
          priority: "required",
          quote: "Kubernetes required",
          alternatives: ["Kubernetes"],
        },
        { label: "C", priority: "preferred", quote: "C,", alternatives: ["C"] },
        { label: "C++", priority: "preferred", quote: "C++", alternatives: ["C++"] },
        { label: "C#", priority: "preferred", quote: "C#", alternatives: ["C#"] },
      ],
    });

    expect(verified.rejectedCount).toBe(1);
    expect(verified.requirements.map((r) => r.label)).toEqual([
      "React or Vue",
      "TypeScript",
      "Accessibility testing",
      "GraphQL",
      "C",
      "C++",
      "C#",
    ]);

    // Coverage against LinkedIn sample: React + TypeScript supported (2 of 3); repeating React adds no extra coverage
    const coverage = evaluateJobCoverage({
      draft: {
        ...SAMPLE_LINKEDIN_DRAFT,
        about: "React React React Developer.",
      },
      isProfilePartial: false,
      requirements: verified.requirements.slice(0, 4),
      requirementsListConfirmed: true,
    });
    expect(coverage.showDefinitiveRatio).toBe(true);
    expect(coverage.supportedRequiredCount).toBe(2);
    expect(coverage.confirmedRequiredCount).toBe(3);

    // Unconfirmed list or partial profile withholds definitive ratio
    const unconfirmed = evaluateJobCoverage({
      draft: SAMPLE_LINKEDIN_DRAFT,
      isProfilePartial: false,
      requirements: verified.requirements.slice(0, 4),
      requirementsListConfirmed: false,
    });
    expect(unconfirmed.showDefinitiveRatio).toBe(false);
  });

  test("rejects negations and learning/interested phrases and keeps resume-only skills separate", () => {
    expect(
      findSupportingPhrase("Currently learning GraphQL and interested in Rust.", "GraphQL")
    ).toBeNull();
    expect(
      findSupportingPhrase("No experience with Kubernetes yet.", "Kubernetes")
    ).toBeNull();
    expect(
      findSupportingPhrase("Built checkout UI using React and TypeScript.", "React")
    ).toContain("React");

    const reqs = extractDeterministicJobRequirements(
      "Required: React or Vue, TypeScript, and PostgreSQL."
    );
    expect(reqs.some((r) => r.label === "React or Vue")).toBe(true);

    // PostgreSQL is NOT in LinkedIn sample, ONLY in selected saved resume
    const coverage = evaluateJobCoverage({
      draft: SAMPLE_LINKEDIN_DRAFT,
      isProfilePartial: false,
      requirements: reqs,
      requirementsListConfirmed: true,
      confirmedResume: {
        ...PERSONA_SEEDS["fullstack-engineer"],
        skills: [{ id: "s1", category: "DB", items: ["PostgreSQL"] }],
      },
    });
    const pgMatch = coverage.requiredMatches.find((m) =>
      m.requirement.alternatives.includes("PostgreSQL")
    );
    expect(pgMatch?.status).toBe("resume_only");
    // Resume-only does NOT count toward visible profile supportedRequiredCount
    expect(coverage.supportedRequiredCount).toBe(2);
  });
});
