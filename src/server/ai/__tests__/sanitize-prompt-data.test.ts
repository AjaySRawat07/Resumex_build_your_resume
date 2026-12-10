/**
 * @jest-environment node
 */

import { sanitizeResumeForPrompt } from "@/server/ai/sanitize-prompt-data";
import { PERSONA_SEEDS } from "@/types/resume";

describe("sanitizeResumeForPrompt", () => {
  it("strips avatarUrl, email, phone, internal IDs, and sectionOrder before prompt serialization", () => {
    const input = structuredClone(PERSONA_SEEDS["fullstack-engineer"]);
    input.personalInfo.avatarUrl =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ";

    const safe = sanitizeResumeForPrompt(input);
    const serialized = JSON.stringify(safe);

    expect(serialized).not.toContain("data:image/png");
    expect(serialized).not.toContain("avatarUrl");
    expect(serialized).not.toContain("sectionOrder");
    expect(serialized).not.toContain(input.personalInfo.email);
    expect(serialized).not.toContain(input.personalInfo.phone);
    expect(serialized).not.toContain('"id":');

    expect(safe.personalInfo.fullName).toBe(input.personalInfo.fullName);
    expect(safe.experience[0]?.company).toBe(input.experience[0]?.company);
    expect(safe.skills.length).toBeGreaterThan(0);
  });

  it("strips data: base64 payloads embedded in any text field and truncates oversized copy", () => {
    const safe = sanitizeResumeForPrompt({
      personalInfo: {
        fullName: "  Sample Candidate  ",
        role: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        location: "Remote",
        linkedin: "https://linkedin.com/in/sample",
        github: "",
        portfolio: "",
      },
      summary: "A".repeat(2000),
      experience: [
        {
          id: "exp-secret",
          company: "Northwind",
          role: "Engineer",
          location: "Remote",
          startDate: "2024",
          endDate: "Present",
          bullets: [
            "data:application/pdf;base64,JVBERi0xLjQ=",
            "Reduced p95 latency by 35%.",
          ],
        },
      ],
      projects: [],
      education: [],
      skills: [{ id: "sk-1", category: "Empty", items: [] }],
    });

    expect(safe.personalInfo.fullName).toBe("Sample Candidate");
    expect(safe.personalInfo.role).toBe("");
    expect(safe.summary).toHaveLength(1600);
    expect(safe.experience[0]?.bullets).toEqual(["Reduced p95 latency by 35%."]);
    expect(safe.skills).toEqual([]);
  });

  it("handles null or malformed inputs without throwing", () => {
    const safe = sanitizeResumeForPrompt(null);
    expect(safe.personalInfo.fullName).toBe("");
    expect(safe.experience).toEqual([]);
  });
});
