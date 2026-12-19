/** @jest-environment node */
import {
  computeMatchingRoles,
  mergeRecommendedRoles,
} from "@/server/ai/role-matcher";
import { PERSONA_SEEDS } from "@/types/resume";

const SAMPLE_RESUME_TEXT = `Ajay Singh Rawat
Full Stack Software Engineer
ajay@example.com | github.com/example

Summary
Full-stack software engineer with 3+ years of experience designing and shipping React, Next.js, TypeScript, Node.js, Express.js, PostgreSQL, and MongoDB web applications.

Experience
- Engineered 15+ reusable ReactJS and Next.js components cutting initial bundle size by 34%.
- Built Node.js and Express.js REST APIs backed by PostgreSQL and MongoDB serving 40,000 monthly active users.
- Automated CI/CD pipelines with GitHub Actions and maintained Docker environments for zero-downtime deployments.

Skills
React, Next.js, TypeScript, Node.js, Express.js, PostgreSQL, MongoDB, Docker, GitHub Actions, CI/CD, Playwright, Jest`;

describe("computeMatchingRoles", () => {
  it("returns 4 distinct grounded role recommendations with evidence from the resume", () => {
    const roles = computeMatchingRoles(SAMPLE_RESUME_TEXT);
    expect(roles).toHaveLength(4);

    const titles = roles.map((r) => r.title);
    expect(new Set(titles).size).toBe(4);
    expect(titles).toEqual(
      expect.arrayContaining([
        "Frontend Developer",
        "Backend Developer",
        "Full Stack Developer",
        "DevOps Engineer",
      ])
    );

    for (const role of roles) {
      expect(role.matchScore).toBeGreaterThanOrEqual(40);
      expect(role.matchScore).toBeLessThanOrEqual(95);
      expect(role.summary.length).toBeGreaterThan(40);
      expect(role.targetJobDescription.length).toBeGreaterThan(60);
      expect(role.matchedSkills.length).toBeGreaterThan(0);
    }

    const frontend = roles.find((r) => r.title === "Frontend Developer")!;
    expect(frontend.summary).toContain("React");
    expect(frontend.summary).toContain("Engineered 15+ reusable ReactJS");
  });

  it("works with structured ResumeData and merges optional AI role summaries safely", () => {
    const deterministic = computeMatchingRoles(
      SAMPLE_RESUME_TEXT,
      PERSONA_SEEDS["fullstack-engineer"]
    );
    const merged = mergeRecommendedRoles(deterministic, [
      {
        title: "Frontend Developer",
        matchScore: 92,
        summary:
          "Strong React and Next.js component engineering evidenced by your reusable UI work.",
        matchedSkills: ["React", "Next.js", "TypeScript"],
      },
      {
        title: "Platform Engineer",
        matchScore: 150, // out-of-range score should be clamped
        summary:
          "Hands-on Docker and GitHub Actions automation shows solid platform reliability skills.",
        matchedSkills: ["Docker", "CI/CD"],
      },
    ]);

    expect(merged).toHaveLength(4);
    expect(merged[0].title).toBe("Frontend Developer");
    expect(merged[0].summary).toContain("Strong React and Next.js");
    expect(merged[0].targetJobDescription.length).toBeGreaterThan(60);

    const platform = merged.find((r) => r.title === "Platform Engineer")!;
    expect(platform.matchScore).toBeLessThanOrEqual(98);
    expect(platform.targetJobDescription).toContain("Platform Engineer");
  });
});

test("omits unsupported roles and does not equate generic APIs with FastAPI", () => {
  expect(
    computeMatchingRoles("Taught French in primary school classrooms.")
  ).toEqual([]);
  const matches = computeMatchingRoles(
    "Built React and Node.js APIs for 500 users."
  );
  expect(matches.flatMap((role) => role.matchedSkills)).not.toEqual(
    expect.arrayContaining(["FastAPI"])
  );
  expect(matches.every((role) => role.matchedSkills.length > 0)).toBe(true);
});
