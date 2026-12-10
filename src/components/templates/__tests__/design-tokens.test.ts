import {
  filterResumeDataForDesign,
  isDefaultDesignConfig,
  resolveDesignMetrics,
} from "@/components/templates/design-tokens";
import { getTemplateFromRegistry } from "@/components/templates/registry";
import {
  DEFAULT_RESUME_DESIGN,
  normalizeResumeDesign,
  PERSONA_SEEDS,
} from "@/types/resume";

describe("design-tokens (HTML + PDF design parity)", () => {
  const sampleData = PERSONA_SEEDS["fullstack-engineer"];
  const classicSerifPreset = getTemplateFromRegistry("harvard-ats-classic");
  const modernSansPreset = getTemplateFromRegistry("white-minimalist-timeline");

  it("keeps defaults completely transparent (scale 1, delta 0, data untouched)", () => {
    expect(isDefaultDesignConfig(DEFAULT_RESUME_DESIGN)).toBe(true);
    expect(isDefaultDesignConfig(undefined)).toBe(true);

    const filtered = filterResumeDataForDesign(sampleData, DEFAULT_RESUME_DESIGN);
    expect(filtered).toBe(sampleData);

    const serifMetrics = resolveDesignMetrics(
      classicSerifPreset,
      DEFAULT_RESUME_DESIGN
    );
    expect(serifMetrics.isDefaultVisual).toBe(true);
    expect(serifMetrics.fontScale).toBe(1);
    expect(serifMetrics.spacingScale).toBe(1);
    expect(serifMetrics.lineHeightDelta).toBe(0);
    expect(serifMetrics.marginScale).toBe(1);
    expect(serifMetrics.pdfBodyRegular).toBe("Times-Roman");
    expect(serifMetrics.pdfHeadingBold).toBe("Times-Bold");

    const sansMetrics = resolveDesignMetrics(
      modernSansPreset,
      DEFAULT_RESUME_DESIGN
    );
    expect(sansMetrics.pdfBodyRegular).toBe("Helvetica");
    expect(sansMetrics.pdfHeadingBold).toBe("Helvetica-Bold");
  });

  it("maps font pairings, font size, spacing, and margins consistently across presets", () => {
    const editorial = resolveDesignMetrics(modernSansPreset, {
      fontPairing: "editorial",
      fontSize: "large",
      spacing: "relaxed",
      margins: "wide",
      hiddenSections: [],
    });

    expect(editorial.isDefaultVisual).toBe(false);
    expect(editorial.pdfBodyRegular).toBe("Helvetica");
    expect(editorial.pdfHeadingBold).toBe("Times-Bold");
    expect(editorial.fontScale).toBeGreaterThan(1);
    expect(editorial.spacingScale).toBeGreaterThan(1);
    expect(editorial.lineHeightDelta).toBeGreaterThan(0);
    expect(editorial.marginScale).toBeGreaterThan(1);

    const compact = resolveDesignMetrics(classicSerifPreset, {
      fontPairing: "sans",
      fontSize: "compact",
      spacing: "compact",
      margins: "narrow",
      hiddenSections: [],
    });
    expect(compact.pdfBodyRegular).toBe("Helvetica");
    expect(compact.pdfHeadingBold).toBe("Helvetica-Bold");
    expect(compact.fontScale).toBeLessThan(1);
    expect(compact.spacingScale).toBeLessThan(1);
    expect(compact.marginScale).toBeLessThan(1);
  });

  it("hides toggled sections cleanly without mutating the source ResumeData", () => {
    const filtered = filterResumeDataForDesign(sampleData, {
      ...DEFAULT_RESUME_DESIGN,
      hiddenSections: ["summary", "projects"],
    });

    expect(filtered.summary).toBe("");
    expect(filtered.projects).toEqual([]);
    expect(filtered.sectionOrder).not.toContain("summary");
    expect(filtered.sectionOrder).not.toContain("projects");
    expect(filtered.experience.length).toBe(sampleData.experience.length);

    // Original data must remain untouched
    expect(sampleData.summary.length).toBeGreaterThan(0);
    expect(sampleData.projects.length).toBeGreaterThan(0);
  });

  it("upgrades legacy { accentColor } themeConfig records cleanly", () => {
    const upgraded = normalizeResumeDesign({ accentColor: "#1E40AF" });
    expect(upgraded).toEqual({
      accentColor: "#1E40AF",
      fontPairing: "template",
      fontSize: "default",
      spacing: "default",
      margins: "default",
      hiddenSections: [],
    });

    const invalid = normalizeResumeDesign({ accentColor: "not-a-hex" }, "#0F172A");
    expect(invalid.accentColor).toBe("#0F172A");
    expect(invalid.fontPairing).toBe("template");
  });
});
