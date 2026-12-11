import {
  applyBulletTrims,
  buildFitCandidates,
  describeDesignChanges,
  estimateResumePageCount,
  executeFitToOnePagePlan,
  isAtSafeReadableFloor,
  MAX_FIT_ATTEMPTS,
  rankBulletsToTrim,
  SAFE_READABLE_FLOOR,
} from "@/lib/fit-to-one-page";
import {
  DEFAULT_RESUME_DESIGN,
  PERSONA_SEEDS,
  type ResumeData,
  type ResumeDesignConfig,
} from "@/types/resume";

describe("fit-to-one-page planner", () => {
  describe("buildFitCandidates", () => {
    it("never exceeds MAX_FIT_ATTEMPTS (6) even from the loosest design config", () => {
      const loosest: ResumeDesignConfig = {
        ...DEFAULT_RESUME_DESIGN,
        spacing: "relaxed",
        margins: "wide",
        fontSize: "large",
        fontPairing: "editorial",
        hiddenSections: ["projects"],
      };

      const candidates = buildFitCandidates(loosest);
      expect(candidates.length).toBeGreaterThanOrEqual(2);
      expect(candidates.length).toBeLessThanOrEqual(MAX_FIT_ATTEMPTS);

      // Attempt 1 always verifies current settings first
      expect(candidates[0].design.spacing).toBe("relaxed");
      expect(candidates[0].design.margins).toBe("wide");
      expect(candidates[0].design.fontSize).toBe("large");

      // Final attempt stops cleanly at the readable safety floor
      const last = candidates[candidates.length - 1];
      expect(isAtSafeReadableFloor(last.design)).toBe(true);
      expect(last.design.spacing).toBe(SAFE_READABLE_FLOOR.spacing);
      expect(last.design.margins).toBe(SAFE_READABLE_FLOOR.margins);
      expect(last.design.fontSize).toBe(SAFE_READABLE_FLOOR.fontSize);

      // Preserves unrelated design preferences like fontPairing and hiddenSections
      for (const c of candidates) {
        expect(c.design.fontPairing).toBe("editorial");
        expect(c.design.hiddenSections).toEqual(["projects"]);
      }
    });

    it("tightens spacing and margins before shrinking fontSize from default config", () => {
      const candidates = buildFitCandidates(DEFAULT_RESUME_DESIGN);
      expect(candidates.length).toBe(4);
      expect(candidates.map((c) => [c.design.spacing, c.design.margins, c.design.fontSize])).toEqual([
        ["default", "default", "default"],
        ["compact", "default", "default"],
        ["compact", "narrow", "default"],
        ["compact", "narrow", "compact"],
      ]);
    });

    it("produces only 1 candidate when already at the safe readable floor", () => {
      const atFloor: ResumeDesignConfig = {
        ...DEFAULT_RESUME_DESIGN,
        ...SAFE_READABLE_FLOOR,
      };
      const candidates = buildFitCandidates(atFloor);
      expect(candidates).toHaveLength(1);
      expect(candidates[0].label).toBe("Current layout");
    });
  });

  describe("estimateResumePageCount", () => {
    it("estimates 1 page for a concise resume and >= 2 pages for a very long multi-role resume", () => {
      const concise: ResumeData = {
        ...PERSONA_SEEDS["frontend-engineer"],
        experience: PERSONA_SEEDS["frontend-engineer"].experience.slice(0, 1),
        projects: [],
      };
      expect(
        estimateResumePageCount(concise, DEFAULT_RESUME_DESIGN, "harvard-ats-classic")
      ).toBe(1);

      const dense: ResumeData = {
        ...PERSONA_SEEDS["fullstack-engineer"],
        experience: Array.from({ length: 5 }, (_, idx) => ({
          id: `exp-${idx}`,
          company: `Company ${idx + 1}`,
          role: "Senior Software Engineer",
          location: "Remote",
          startDate: "2020",
          endDate: "2025",
          bullets: [
            "Architected high-throughput TypeScript and PostgreSQL services handling millions of daily API events with full observability and automated failover testing.",
            "Led cross-functional frontend performance initiatives reducing LCP and CLS metrics across customer dashboards.",
            "Mentored 6 engineers on testing best practices, CI/CD release gates, and resilient cloud deployments.",
            "Owned quarterly reliability reviews, SLA monitoring, and incident post-mortems across distributed microservices.",
          ],
        })),
      };
      expect(
        estimateResumePageCount(dense, DEFAULT_RESUME_DESIGN, "harvard-ats-classic")
      ).toBeGreaterThanOrEqual(2);
    });
  });

  describe("rankBulletsToTrim & applyBulletTrims", () => {
    const sampleResume: ResumeData = {
      ...PERSONA_SEEDS["fullstack-engineer"],
      experience: [
        {
          id: "exp-recent",
          company: "Northstar Cloud",
          role: "Senior Full-Stack Engineer",
          location: "Remote",
          startDate: "2024",
          endDate: "Present",
          bullets: [
            "Scaled Kubernetes and TypeScript microservices cutting p95 latency by 42% across 120k daily users.",
            "Helped organize team office supplies and weekly social calendars.",
          ],
        },
        {
          id: "exp-older",
          company: "Legacy Co",
          role: "Junior Developer",
          location: "Remote",
          startDate: "2020",
          endDate: "2022",
          bullets: [
            "Worked on internal intranet brochure pages with static HTML files.",
            "Migrated legacy PostgreSQL tables to indexed schemas reducing report time by 35%.",
          ],
        },
      ],
      projects: [],
    };

    const targetJd =
      "Hiring a Senior Full-Stack Engineer with deep experience in TypeScript, Kubernetes, PostgreSQL, and microservices.";

    it("ranks unquantified non-JD passive bullets ahead of JD-matched quantified bullets", () => {
      const ranked = rankBulletsToTrim(sampleResume, targetJd, {
        maxSuggestions: 4,
      });

      expect(ranked).toHaveLength(4);
      // Top two candidates to trim must be the two weak non-JD bullets
      const topTwoIds = ranked.slice(0, 2).map((r) => r.id);
      expect(topTwoIds).toContain("exp:exp-older:0");
      expect(topTwoIds).toContain("exp:exp-recent:1");

      // Strongest bullet (recent role + Kubernetes + TypeScript + 42% + 120k users) must rank last
      expect(ranked[ranked.length - 1].id).toBe("exp:exp-recent:0");
      expect(ranked[ranked.length - 1].jdKeywordHits).toBeGreaterThanOrEqual(2);
      expect(ranked[ranked.length - 1].hasMetric).toBe(true);
    });

    it("immutably removes only selected bullets via applyBulletTrims", () => {
      const trimmed = applyBulletTrims(
        sampleResume,
        new Set(["exp:exp-older:0", "exp:exp-recent:1"])
      );

      // Original untouched
      expect(sampleResume.experience[0].bullets).toHaveLength(2);
      expect(sampleResume.experience[1].bullets).toHaveLength(2);

      // Only the two selected bullets removed
      expect(trimmed.experience[0].bullets).toEqual([
        sampleResume.experience[0].bullets[0],
      ]);
      expect(trimmed.experience[1].bullets).toEqual([
        sampleResume.experience[1].bullets[1],
      ]);
    });

    it("skips bullets inside hidden sections", () => {
      const ranked = rankBulletsToTrim(sampleResume, targetJd, {
        hiddenSections: ["experience"],
      });
      expect(ranked).toEqual([]);
    });
  });

  describe("describeDesignChanges", () => {
    it("formats human-readable diffs for changed spacing, margins, and font size", () => {
      expect(
        describeDesignChanges(DEFAULT_RESUME_DESIGN, {
          ...DEFAULT_RESUME_DESIGN,
          spacing: "compact",
          margins: "narrow",
        })
      ).toEqual(["Spacing: default → compact", "Margins: default → narrow"]);
    });
  });

  describe("executeFitToOnePagePlan", () => {
    it("stops after attempt 1 when the real PDF is already 1 page", async () => {
      const measure = jest.fn().mockResolvedValue(1);
      const res = await executeFitToOnePagePlan({
        data: PERSONA_SEEDS["fullstack-engineer"],
        designConfig: DEFAULT_RESUME_DESIGN,
        jobDescription: "",
        measurePageCount: measure,
      });

      expect(measure).toHaveBeenCalledTimes(1);
      expect(res.status).toBe("already_one_page");
      expect(res.initialPageCount).toBe(1);
      expect(res.finalPageCount).toBe(1);
      expect(res.attempts).toHaveLength(1);
    });

    it("stops on the first candidate that achieves 1 real PDF page", async () => {
      const measure = jest
        .fn()
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1);

      const res = await executeFitToOnePagePlan({
        data: PERSONA_SEEDS["fullstack-engineer"],
        designConfig: DEFAULT_RESUME_DESIGN,
        jobDescription: "",
        measurePageCount: measure,
      });

      expect(measure).toHaveBeenCalledTimes(3);
      expect(res.status).toBe("fitted");
      expect(res.initialPageCount).toBe(2);
      expect(res.finalPageCount).toBe(1);
      expect(res.recommendedDesign.spacing).toBe("compact");
      expect(res.recommendedDesign.margins).toBe("narrow");
      expect(res.recommendedDesign.fontSize).toBe("default");
    });

    it("never runs more than 6 attempts and returns ranked trim suggestions if still > 1 page", async () => {
      const loosest: ResumeDesignConfig = {
        ...DEFAULT_RESUME_DESIGN,
        spacing: "relaxed",
        margins: "wide",
        fontSize: "large",
      };
      const measure = jest.fn().mockResolvedValue(2);

      const res = await executeFitToOnePagePlan({
        data: PERSONA_SEEDS["fullstack-engineer"],
        designConfig: loosest,
        jobDescription: "Hiring for TypeScript, Next.js, and PostgreSQL.",
        measurePageCount: measure,
      });

      expect(measure).toHaveBeenCalledTimes(MAX_FIT_ATTEMPTS);
      expect(res.status).toBe("needs_trim");
      expect(res.finalPageCount).toBe(2);
      expect(isAtSafeReadableFloor(res.recommendedDesign)).toBe(true);
      expect(res.trimSuggestions.length).toBeGreaterThan(0);
    });
  });
});
