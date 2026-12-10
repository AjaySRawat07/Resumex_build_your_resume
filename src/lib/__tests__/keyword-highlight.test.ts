import {
  analyzeLiveKeywords,
  evaluateBulletNeedFix,
  tokenizeHighlightedText,
} from "@/lib/keyword-highlight";
import { PERSONA_SEEDS } from "@/types/resume";

describe("keyword-highlight (live preview matched/missing + Fix this)", () => {
  const sampleResume = PERSONA_SEEDS["fullstack-engineer"];

  it("identifies matched and missing JD keywords deterministically", () => {
    const summary = analyzeLiveKeywords(
      sampleResume,
      "Senior Full-Stack Engineer skilled in TypeScript, React, Next.js, Kubernetes, and Terraform."
    );

    expect(summary.hasJobDescription).toBe(true);
    expect(summary.matched).toEqual(
      expect.arrayContaining(["TypeScript", "React", "Next.js"])
    );
    expect(summary.missing).toEqual(
      expect.arrayContaining(["Kubernetes", "Terraform"])
    );
  });

  it("handles empty job descriptions honestly", () => {
    const empty = analyzeLiveKeywords(sampleResume, "");
    expect(empty.hasJobDescription).toBe(false);
    expect(empty.matched).toEqual([]);
    expect(empty.missing).toEqual([]);
  });

  it("tokenizes matched terms case-insensitively without splitting partial words", () => {
    const segments = tokenizeHighlightedText(
      "Built Next.js apps with React and TypeScript.",
      ["Next.js", "TypeScript"]
    );

    const highlighted = segments
      .filter((s) => s.highlighted)
      .map((s) => s.text);
    expect(highlighted).toEqual(["Next.js", "TypeScript"]);
    expect(segments.map((s) => s.text).join("")).toBe(
      "Built Next.js apps with React and TypeScript."
    );
  });

  it("flags weak or unquantified bullets for the Fix this shortcut", () => {
    const weak = evaluateBulletNeedFix(
      "Worked on internal pages and helped fix issues.",
      ["React", "TypeScript"]
    );
    expect(weak.needsFix).toBe(true);

    const strong = evaluateBulletNeedFix(
      "Architected React and TypeScript checkout flow reducing latency by 42%.",
      ["React", "TypeScript"]
    );
    expect(strong.needsFix).toBe(false);
  });
});
