import { resumeDataInputSchema } from "@/types/resume";
import { computeDeterministicAtsScore } from "./ats-scorer";

export function normalizeScanText(input: string) {
  return input
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/\p{Cf}/gu, "")
    .replace(/[•◦▪●‣]/gu, "\n- ")
    .replace(/[^\S\n]|(?!\n)\p{Cc}/gu, " ")
    .replace(/(\p{L})- *\n *(?=\p{Ll})/gu, "$1")
    .replace(/ +/g, " ")
    .replace(/ *\n[ \n]*/g, "\n")
    .trim();
}

// Use section and line evidence for scoring only. Never save inferred records.
export function scorePlainText(text: string, jd: string) {
  const lines = text.split("\n");
  const bullets = lines.filter((line) =>
    /^[-*] |^(built|led|delivered|implemented|reduced|improved|developed|created|shipped) /i.test(
      line
    )
  );
  const data = resumeDataInputSchema.parse({
    personalInfo: {
      fullName: lines[0].length <= 80 ? lines[0] : "",
      role: lines[1]?.length <= 80 ? lines[1] : "",
      email: text.match(/[^\s@]{1,80}@[^\s@]{1,80}/)?.[0].slice(0, 160) ?? "",
      phone: text.match(/\+?\d[\d ()-]{8,18}\d/)?.[0] ?? "",
      location: "",
      linkedin: text.includes("linkedin.com/") ? "linkedin.com" : "",
      github: text.includes("github.com/") ? "github.com" : "",
      portfolio: "",
    },
    summary: /^(summary|profile|objective)\b/im.test(text)
      ? text.slice(0, 2000)
      : "",
    experience: [],
    projects: [],
    education: [],
    skills: [],
    sectionOrder: ["summary", "experience", "projects", "education", "skills"],
  });
  return computeDeterministicAtsScore(data, jd, { text, bullets });
}
