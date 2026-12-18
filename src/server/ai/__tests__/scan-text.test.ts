/** @jest-environment node */
import { extractJdKeywords } from "../ats-scorer";
import { normalizeScanText, scorePlainText } from "../scan-text";
import {
  linkedin,
  decorated,
  skills,
  resume,
} from "../../../../e2e/fixtures/jobs";

test("normalizes copied text without losing programming punctuation", () => {
  expect(
    normalizeScanText("Ｆｒｏｎｔ\u200b-\r\nend\t\u00a0C#\x00• CI/CD")
  ).toBe("Frontend C#\n- CI/CD");
  expect(normalizeScanText("a\r\nb\rc")).toBe("a\nb\nc");
});

test("canonical extraction preserves punctuation and aliases", () => {
  expect(
    extractJdKeywords(skills).canonicalMatches.map((t) => t.canonical)
  ).toEqual(expect.arrayContaining(["C++", "C#", ".NET", "CI/CD"]));
  expect(
    scorePlainText("cpp csharp dotnet github actions", skills).keywordScore
  ).toBe(100);
});

test("LinkedIn copying artifacts preserve keyword scores and evidence", () => {
  const score = scorePlainText(resume, linkedin);
  expect(score.matchedKeywords).toEqual(
    expect.arrayContaining(["React", "Node.js"])
  );
  expect(score.missingKeywords).toEqual(
    expect.arrayContaining([
      "Angular",
      "Vue",
      "Java",
      "Go",
      "Python",
      "Next.js",
    ])
  );
  expect(
    scorePlainText(resume, normalizeScanText(decorated)).keywordScore
  ).toBe(score.keywordScore);
});
