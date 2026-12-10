import {
  analyzeExtractedPdfItems,
  type PdfTextItem,
} from "@/lib/ats-xray-analyzer";
import { PERSONA_SEEDS } from "@/types/resume";

describe("ats-xray-analyzer", () => {
  const sampleData = PERSONA_SEEDS["fullstack-engineer"];

  it("passes cleanly for single-column linear text with readable fonts and complete contact info", () => {
    const items: PdfTextItem[] = [
      {
        str: sampleData.personalInfo.fullName,
        x: 36,
        y: 780,
        width: 140,
        fontSize: 20,
        page: 1,
      },
      {
        str: `${sampleData.personalInfo.email} | ${sampleData.personalInfo.phone}`,
        x: 36,
        y: 750,
        width: 240,
        fontSize: 8.4,
        page: 1,
      },
      {
        str: "EXPERIENCE",
        x: 36,
        y: 710,
        width: 90,
        fontSize: 9.2,
        page: 1,
      },
      {
        str: "Senior Engineer",
        x: 36,
        y: 690,
        width: 110,
        fontSize: 9.8,
        page: 1,
      },
      {
        str: "2024 – Present",
        x: 470,
        y: 691, // Same visual line as role title! Must NOT trigger column warning
        width: 80,
        fontSize: 8.2,
        page: 1,
      },
      {
        str: "Engineered distributed Next.js systems.",
        x: 36,
        y: 672,
        width: 220,
        fontSize: 8.8,
        page: 1,
      },
    ];

    const report = analyzeExtractedPdfItems(items, sampleData, 1);
    expect(report.passed).toBe(true);
    expect(report.warnings).toEqual([]);
    expect(report.minFontSize).toBe(8.4);
    expect(report.extractedText).toContain(sampleData.personalInfo.fullName);
    expect(report.extractedText).toContain(sampleData.personalInfo.email);
  });

  it("flags two-column splits, missing contact info, garbled PUA symbols, and small fonts (< 7.8pt)", () => {
    const brokenData = {
      ...sampleData,
      personalInfo: {
        ...sampleData.personalInfo,
        email: "",
      },
    };

    const items: PdfTextItem[] = [
      {
        str: sampleData.personalInfo.fullName,
        x: 30,
        y: 740,
        width: 120,
        fontSize: 16,
        page: 1,
      },
      {
        str: "SIDEBAR SKILLS \uE001",
        x: 30,
        y: 520,
        width: 100,
        fontSize: 7.2,
        page: 1,
      },
      {
        str: "MAIN EXPERIENCE",
        x: 240,
        y: 760, // Jumps back up > 120pt from right column
        width: 120,
        fontSize: 9,
        page: 1,
      },
    ];

    const report = analyzeExtractedPdfItems(items, brokenData, 1);
    expect(report.passed).toBe(false);

    const categories = report.warnings.map((w) => w.category);
    expect(categories).toContain("mixed_columns");
    expect(categories).toContain("missing_contact");
    expect(categories).toContain("garbled_symbols");
    expect(categories).toContain("small_text");
    expect(report.minFontSize).toBe(7.2);

    const contactWarn = report.warnings.find(
      (w) => w.category === "missing_contact"
    );
    expect(contactWarn?.targetTab).toBe("profile");
  });
});
