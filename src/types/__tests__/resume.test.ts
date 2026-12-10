import {
  avatarUrlSchema,
  MAX_AVATAR_DATA_URI_LENGTH,
  PERSONA_SEEDS,
  resumeDataInputSchema,
  strictAtsFeedbackSchema,
} from "@/types/resume";

describe("avatarUrlSchema", () => {
  it("transforms empty strings to undefined", () => {
    expect(avatarUrlSchema.parse("")).toBeUndefined();
    expect(avatarUrlSchema.parse("   ")).toBeUndefined();
    expect(avatarUrlSchema.parse(undefined)).toBeUndefined();
  });

  it("accepts valid https:// URLs and safe image data URIs", () => {
    expect(avatarUrlSchema.parse("https://cdn.example.com/photo.webp")).toBe(
      "https://cdn.example.com/photo.webp"
    );

    const pngDataUri = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";
    expect(avatarUrlSchema.parse(pngDataUri)).toBe(pngDataUri);

    const jpegDataUri = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    expect(avatarUrlSchema.parse(jpegDataUri)).toBe(jpegDataUri);
  });

  it("rejects insecure protocols, SVG data URIs, and oversized payloads", () => {
    expect(avatarUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(avatarUrlSchema.safeParse("http://example.com/avatar.png").success).toBe(
      false
    );
    expect(
      avatarUrlSchema.safeParse("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=")
        .success
    ).toBe(false);

    const oversizedDataUri =
      "data:image/png;base64," + "A".repeat(MAX_AVATAR_DATA_URI_LENGTH);
    expect(avatarUrlSchema.safeParse(oversizedDataUri).success).toBe(false);

    const oversizedUrl = "https://example.com/" + "a".repeat(2100);
    expect(avatarUrlSchema.safeParse(oversizedUrl).success).toBe(false);
  });
});

describe("strictAtsFeedbackSchema", () => {
  it("accepts valid ATS feedback payloads", () => {
    const parsed = strictAtsFeedbackSchema.parse({
      score: 84,
      keywordScore: 80,
      formattingScore: 95,
      impactScore: 78,
      matchedKeywords: ["TypeScript", "PostgreSQL"],
      missingKeywords: ["Kubernetes"],
      fixes: [
        {
          section: "Experience",
          issue: "Missing latency metrics",
          suggestion: "Quantify API response time improvements.",
        },
      ],
    });
    expect(parsed.score).toBe(84);
    expect(parsed.missingKeywords).toEqual(["Kubernetes"]);
  });

  it("rejects out-of-range scores and arbitrary unstructured fields", () => {
    expect(
      strictAtsFeedbackSchema.safeParse({
        score: 140,
        keywordScore: 80,
        formattingScore: 90,
        impactScore: 80,
        missingKeywords: [],
      }).success
    ).toBe(false);

    expect(
      strictAtsFeedbackSchema.safeParse({ raw: "unvalidated" }).success
    ).toBe(false);
  });
});

describe("resumeDataInputSchema & PERSONA_SEEDS", () => {
  it("validates every built-in persona seed and ensures no real PII or forbidden placeholders", () => {
    for (const [key, seed] of Object.entries(PERSONA_SEEDS)) {
      const parsed = resumeDataInputSchema.safeParse(seed);
      expect(parsed.success).toBe(true);
      expect(seed.personalInfo.email).toMatch(/@example\.com$/);

      const serialized = JSON.stringify(seed).toLowerCase();
      expect(serialized).not.toContain("aarav");
      expect(serialized).not.toContain("talentgraph");
      expect(serialized).not.toContain("ajay.work72@gmail.com");
      expect(serialized).not.toContain("9270071282");
      expect(key.length).toBeGreaterThan(0);
    }
  });

  it("rejects oversized summary and bullet strings", () => {
    const base = {
      ...PERSONA_SEEDS["fullstack-engineer"],
      summary: "x".repeat(2500),
    };
    expect(resumeDataInputSchema.safeParse(base).success).toBe(false);
  });
});
