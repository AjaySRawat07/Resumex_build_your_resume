import type { ResumeData } from "@/types/resume";

export interface DeterministicAtsBreakdown {
  keywordMatch: number;
  sectionCompleteness: number;
  quantifiedBullets: number;
  actionVerbs: number;
  lengthDensity: number;
  contactInfo: number;
  formattingSafety: number;
}

export interface DeterministicFix {
  section: string;
  issue: string;
  suggestion: string;
}

export interface DeterministicAtsResult {
  score: number;
  keywordScore: number;
  formattingScore: number;
  impactScore: number;
  breakdown: DeterministicAtsBreakdown;
  matchedKeywords: string[];
  missingKeywords: string[];
  wordCount: number;
  quantifiedBulletRatio: number;
  fixes: DeterministicFix[];
}

export interface SemanticAtsInput {
  score: number;
  keywordScore: number;
  formattingScore: number;
  impactScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  fixes: DeterministicFix[];
}

export interface HybridAtsResult {
  score: number;
  deterministicScore: number;
  semanticScore: number;
  keywordScore: number;
  formattingScore: number;
  impactScore: number;
  breakdown: DeterministicAtsBreakdown;
  matchedKeywords: string[];
  missingKeywords: string[];
  fixes: DeterministicFix[];
}

/**
 * Curated canonical skill/phrase dictionary + common synonyms for tech, product,
 * and data roles. Each entry maps aliases to a clean canonical display term.
 */
const CANONICAL_TERMS: ReadonlyArray<{
  canonical: string;
  aliases: readonly string[];
}> = [
  { canonical: "TypeScript", aliases: ["typescript", "ts"] },
  { canonical: "JavaScript", aliases: ["javascript", "js", "es6", "ecmascript"] },
  { canonical: "React", aliases: ["react", "react.js", "reactjs"] },
  { canonical: "Next.js", aliases: ["next.js", "nextjs", "next"] },
  { canonical: "Node.js", aliases: ["node.js", "nodejs", "node"] },
  { canonical: "Python", aliases: ["python", "py"] },
  { canonical: "FastAPI", aliases: ["fastapi", "fast api"] },
  { canonical: "Express", aliases: ["express", "express.js", "expressjs"] },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"] },
  { canonical: "MongoDB", aliases: ["mongodb", "mongo"] },
  { canonical: "MySQL", aliases: ["mysql"] },
  { canonical: "SQL", aliases: ["sql", "t-sql", "pl/sql"] },
  { canonical: "Redis", aliases: ["redis", "upstash"] },
  { canonical: "Prisma", aliases: ["prisma", "prisma orm"] },
  { canonical: "Supabase", aliases: ["supabase"] },
  { canonical: "GraphQL", aliases: ["graphql", "gql"] },
  { canonical: "REST APIs", aliases: ["rest", "restful", "rest api", "rest apis"] },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { canonical: "HTML/CSS", aliases: ["html", "html5", "css", "css3"] },
  { canonical: "Zustand", aliases: ["zustand"] },
  { canonical: "Redux", aliases: ["redux", "redux toolkit"] },
  { canonical: "Playwright", aliases: ["playwright"] },
  { canonical: "Jest", aliases: ["jest", "react testing library"] },
  { canonical: "Cypress", aliases: ["cypress"] },
  { canonical: "Automated Testing", aliases: ["unit testing", "e2e", "end-to-end", "automated testing", "integration testing", "tdd"] },
  { canonical: "CI/CD", aliases: ["ci/cd", "cicd", "github actions", "continuous integration", "continuous delivery", "jenkins"] },
  { canonical: "Docker", aliases: ["docker", "containers", "containerization"] },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { canonical: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda"] },
  { canonical: "GCP", aliases: ["gcp", "google cloud", "google cloud platform"] },
  { canonical: "Azure", aliases: ["azure", "microsoft azure"] },
  { canonical: "Terraform", aliases: ["terraform", "iac", "infrastructure as code"] },
  { canonical: "Linux", aliases: ["linux", "unix", "bash"] },
  { canonical: "Git", aliases: ["git", "github", "gitlab"] },
  { canonical: "Generative AI", aliases: ["generative ai", "genai", "llm", "llms", "large language model", "openai", "gemini", "rag"] },
  { canonical: "Machine Learning", aliases: ["machine learning", "ml", "scikit-learn", "pytorch", "tensorflow"] },
  { canonical: "Accessibility", aliases: ["accessibility", "a11y", "wcag", "aria"] },
  { canonical: "Observability", aliases: ["observability", "opentelemetry", "datadog", "prometheus", "grafana", "monitoring"] },
  { canonical: "System Design", aliases: ["system design", "distributed systems", "microservices", "scalability"] },
  { canonical: "Performance Optimization", aliases: ["performance", "core web vitals", "ssr", "caching", "latency"] },
  { canonical: "Java", aliases: ["java", "spring", "spring boot"] },
  { canonical: "Go", aliases: ["golang", "go lang", "go"] },
  { canonical: "Angular", aliases: ["angular", "angularjs"] },
  { canonical: "Vue", aliases: ["vue", "vue.js", "vuejs"] },
  { canonical: "C#", aliases: ["c#", "csharp"] },
  { canonical: ".NET", aliases: [".net", "dotnet"] },
  { canonical: "C++", aliases: ["c++", "cpp"] },
  { canonical: "Data Analytics", aliases: ["tableau", "power bi", "powerbi", "looker", "data visualization", "analytics"] },
  { canonical: "Product Strategy", aliases: ["roadmap", "product strategy", "a/b testing", "experimentation", "kpi", "stakeholder"] },
  { canonical: "Agile/Scrum", aliases: ["agile", "scrum", "sprint", "jira"] },
];

const STOP_WORDS = new Set([
  "about", "above", "across", "after", "again", "against", "align", "also",
  "among", "an", "and", "another", "any", "are", "around", "as", "at", "be",
  "because", "been", "before", "being", "below", "between", "both", "build",
  "building", "built", "but", "by", "can", "candidate", "candidates", "clean",
  "code", "collaborate", "collaboration", "company", "complex", "core",
  "create", "cross", "customer", "data", "day", "deliver", "delivery",
  "description", "design", "develop", "developer", "development", "drive",
  "during", "each", "end", "engineer", "engineering", "engineers", "ensure",
  "environment", "experience", "experienced", "fast", "feature", "features",
  "focus", "for", "from", "full", "functional", "good", "great", "growth",
  "have", "having", "help", "high", "hiring", "how", "ideal", "impact",
  "in", "include", "including", "into", "is", "it", "its", "job", "join",
  "key", "knowledge", "large", "lead", "leading", "level", "looking", "make",
  "manage", "managing", "modern", "more", "most", "must", "need", "new",
  "not", "of", "on", "one", "open", "or", "other", "our", "out", "over",
  "own", "ownership", "partner", "people", "platform", "plus", "position",
  "preferred", "product", "production", "products", "project", "projects",
  "proven", "quality", "reliable", "remote", "required", "requirements",
  "responsibilities", "responsible", "role", "roles", "scale", "seeking",
  "senior", "service", "services", "ship", "shipping", "skills", "software",
  "solutions", "stack", "strong", "support", "system", "systems", "team",
  "teams", "technical", "technology", "that", "the", "their", "them", "they",
  "this", "through", "time", "to", "tools", "understand", "understanding",
  "up", "use", "user", "users", "using", "we", "web", "well", "what", "when",
  "where", "which", "who", "will", "with", "within", "work", "working",
  "world", "write", "writing", "year", "years", "you", "your",
]);

const STRONG_ACTION_VERBS = new Set([
  "accelerated", "architected", "automated", "built", "championed",
  "consolidated", "created", "cut", "debugged", "decreased", "delivered",
  "deployed", "designed", "developed", "diagnosed", "drove", "eliminated",
  "enabled", "engineered", "established", "executed", "expanded", "hardened",
  "implemented", "improved", "increased", "integrated", "launched", "led",
  "lifted", "lowered", "maintained", "mentored", "migrated", "modernized",
  "optimized", "orchestrated", "overhauled", "pioneered", "prevented",
  "produced", "re-architected", "rebuilt", "reduced", "refactored", "released",
  "replaced", "resolved", "revamped", "scaled", "secured", "shipped",
  "shortened", "simplified", "solved", "spearheaded", "standardized",
  "streamlined", "strengthened", "transformed", "troubleshot", "unified",
  "upgraded", "validated",
]);

const WEAK_OPENER_RE =
  /^(worked on|helped with|helped|responsible for|assisted with|assisted|tasked with|participated in|involved in|did|made|handled)\b/i;

const QUANTIFIED_METRIC_RE =
  /(?:\b\d+(?:\.\d+)?\s*(?:%|x|ms|s|sec|seconds|mins|minutes|hours|hrs|k|m|b|\+|req\/s|rps|users|clients|deployments|tests|endpoints|records|transactions|bugs|positions)\b|\$\d+|\b\d{2,}\+?\b)/i;

function clamp(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Lightweight Porter-inspired stemmer for consistent deterministic matching
 * across plural/inflected forms (e.g. "deployments" -> "deploy", "optimized" -> "optimiz").
 */
export function simpleStem(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z0-9+#.]/g, "");
  if (clean.length <= 3) return clean;
  if (clean.endsWith("ies") && clean.length > 4) return clean.slice(0, -3) + "y";
  if (clean.endsWith("ments") && clean.length > 6) return clean.slice(0, -5);
  if (clean.endsWith("ment") && clean.length > 5) return clean.slice(0, -4);
  if (clean.endsWith("ing") && clean.length > 5) return clean.slice(0, -3);
  if (clean.endsWith("ed") && clean.length > 4) return clean.slice(0, -2);
  if (clean.endsWith("es") && clean.length > 4) return clean.slice(0, -2);
  if (clean.endsWith("s") && !clean.endsWith("ss") && clean.length > 4) {
    return clean.slice(0, -1);
  }
  return clean;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsAlias(haystackLower: string, alias: string): boolean {
  if (alias.length <= 2 || alias.includes("+") || alias.includes(".") || alias.includes("/")) {
    const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(alias)}(?:$|[^a-z0-9])`, "i");
    return pattern.test(haystackLower);
  }
  const pattern = new RegExp(`\\b${escapeRegExp(alias)}\\b`, "i");
  return pattern.test(haystackLower);
}

function flattenResumeText(data: ResumeData): string {
  const parts: string[] = [
    data.personalInfo.fullName,
    data.personalInfo.role,
    data.summary,
  ];
  for (const exp of data.experience) {
    parts.push(exp.company, exp.role, ...exp.bullets);
  }
  for (const proj of data.projects) {
    parts.push(proj.name, proj.techStack, ...proj.bullets);
  }
  for (const edu of data.education) {
    parts.push(edu.institution, edu.degree, edu.field);
  }
  for (const grp of data.skills) {
    parts.push(grp.category, ...grp.items);
  }
  return parts.filter(Boolean).join("\n");
}

function extractStemSet(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  return new Set(tokens.map(simpleStem));
}

export function extractJdKeywords(jd: string): {
  canonicalMatches: Array<{ canonical: string; aliases: readonly string[] }>;
  extraTokens: string[];
} {
  const sanitizedJd = jd.replace(/<[^<>]+>/g, " ");
  const lower = sanitizedJd.toLowerCase();
  const canonicalMatches: Array<{ canonical: string; aliases: readonly string[] }> = [];
  const coveredStems = new Set<string>();

  for (const entry of CANONICAL_TERMS) {
    if (entry.aliases.some((alias) => containsAlias(lower, alias))) {
      canonicalMatches.push(entry);
      for (const alias of entry.aliases) {
        for (const piece of alias.split(/\s+/)) {
          coveredStems.add(simpleStem(piece));
        }
      }
    }
  }

  // Also capture high-signal domain terms from the JD that aren't in the static map
  const freq = new Map<string, { display: string; count: number }>();
  const rawTokens = sanitizedJd.match(/[A-Za-z][A-Za-z0-9.+#/-]{2,}/g) ?? [];
  for (const tok of rawTokens) {
    const lowerTok = tok.toLowerCase().replace(/[.]+$/, "");
    if (lowerTok.length > 80 || (lowerTok === "net" && canonicalMatches.some(t => t.canonical === ".NET"))) continue;
    if (STOP_WORDS.has(lowerTok)) continue;
    const stem = simpleStem(lowerTok);
    if (stem.length < 3 || coveredStems.has(stem)) continue;
    const prev = freq.get(stem);
    if (prev) {
      prev.count += 1;
    } else {
      freq.set(stem, { display: tok, count: 1 });
    }
  }

  const extraTokens = [...freq.values()]
    .sort((a, b) => b.count - a.count || a.display.localeCompare(b.display))
    .slice(0, Math.max(0, 14 - canonicalMatches.length))
    .map((entry) => entry.display);

  return { canonicalMatches, extraTokens };
}

/**
 * Pure deterministic TypeScript ATS scorer.
 * Guaranteed reproducible: identical `(resumeData, jobDescription)` always produces
 * the exact same scores, matched/missing keywords, and diagnostic breakdown.
 */
export function computeDeterministicAtsScore(
  resumeData: ResumeData,
  jobDescription: string,
  plain?: { text: string; bullets?: string[] }
): DeterministicAtsResult {
  const resumeText = plain?.text ?? flattenResumeText(resumeData);
  const resumeLower = resumeText.toLowerCase();
  const resumeStems = extractStemSet(resumeText);
  const jdClean = jobDescription.trim();

  const fixes: DeterministicFix[] = [];

  // 1. Keyword & Phrase Match (with stemming + synonym aliases)
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  if (jdClean.length >= 10) {
    const { canonicalMatches, extraTokens } = extractJdKeywords(jdClean);

    for (const term of canonicalMatches) {
      if (term.aliases.some((alias) => containsAlias(resumeLower, alias))) {
        matchedKeywords.push(term.canonical);
      } else {
        missingKeywords.push(term.canonical);
      }
    }

    for (const token of extraTokens) {
      const stem = simpleStem(token);
      if (resumeStems.has(stem)) {
        matchedKeywords.push(token);
      } else {
        missingKeywords.push(token);
      }
    }
  }

  const totalCheckedKeywords = matchedKeywords.length + missingKeywords.length;
  const keywordMatch =
    totalCheckedKeywords > 0
      ? clamp((matchedKeywords.length / totalCheckedKeywords) * 100)
      : 55;

  if (missingKeywords.length > 0) {
    fixes.push({
      section: "Skills & Experience",
      issue: `Missing ${missingKeywords.length} job-description terms (${missingKeywords.slice(0, 4).join(", ")})`,
      suggestion:
        "Add only the missing tools or practices you genuinely have hands-on experience with into your skills and relevant bullets.",
    });
  }

  // 2. Section Completeness
  let sectionScore = 0;
  if (resumeData.summary.trim().length >= 40) sectionScore += 20;
  else {
    fixes.push({
      section: "Summary",
      issue: "Summary is missing or too short",
      suggestion:
        "Add a 2–3 sentence summary grounded in your target role, stack, and measurable outcomes.",
    });
  }
  if (resumeData.experience.length > 0 || (plain && /^(?:(?:work |professional )?experience|employment)\b/im.test(resumeText))) sectionScore += 30;
  if (resumeData.skills.some((g) => g.items.length > 0) || (plain && /^(?:(?:technical )?skills)\b/im.test(resumeText))) sectionScore += 20;
  if (resumeData.education.length > 0 || (plain && /^(?:education)\b/im.test(resumeText))) sectionScore += 15;
  if (resumeData.projects.length > 0 || (plain && /^(?:projects)\b/im.test(resumeText))) sectionScore += 15;
  const sectionCompleteness = clamp(sectionScore);

  // 3 & 4. Quantified Bullet Share + Action-Verb Strength
  const allBullets = plain?.bullets ?? [
    ...resumeData.experience.flatMap((e) => e.bullets),
    ...resumeData.projects.flatMap((p) => p.bullets),
  ]
    .map((b) => b.trim())
    .filter(Boolean);

  let quantifiedCount = 0;
  let strongVerbCount = 0;
  let weakOpenerCount = 0;
  let longBulletCount = 0;

  for (const bullet of allBullets) {
    if (QUANTIFIED_METRIC_RE.test(bullet)) {
      quantifiedCount += 1;
    }
    const firstWord = bullet
      .replace(/^[-•*]\s*/, "")
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z-]/g, "");
    if (firstWord && STRONG_ACTION_VERBS.has(firstWord)) {
      strongVerbCount += 1;
    }
    if (WEAK_OPENER_RE.test(bullet)) {
      weakOpenerCount += 1;
    }
    const bulletWords = bullet.split(/\s+/).length;
    if (bulletWords > 38) {
      longBulletCount += 1;
    }
  }

  const quantifiedBulletRatio =
    allBullets.length > 0 ? quantifiedCount / allBullets.length : 0;
  // Target >= 65% quantified bullets for 100/100
  const quantifiedBullets =
    allBullets.length > 0
      ? clamp((quantifiedBulletRatio / 0.65) * 100)
      : 0;

  if (allBullets.length > 0 && quantifiedBulletRatio < 0.5) {
    fixes.push({
      section: "Experience",
      issue: `Only ${quantifiedCount} of ${allBullets.length} bullets include concrete metrics`,
      suggestion:
        "Quantify scope, latency, reliability, or user impact on at least half of your bullets without inventing numbers.",
    });
  }

  const actionVerbs =
    allBullets.length > 0
      ? clamp(
          ((strongVerbCount / allBullets.length) * 100) -
            weakOpenerCount * 12
        )
      : 0;

  if (weakOpenerCount > 0) {
    fixes.push({
      section: "Experience",
      issue: `${weakOpenerCount} bullet${weakOpenerCount === 1 ? "" : "s"} start with passive phrasing (e.g. "Worked on", "Responsible for")`,
      suggestion:
        "Open each bullet with a specific ownership verb such as Architected, Automated, Built, Migrated, or Reduced.",
    });
  }

  // 5. Length & Density (ideal 1-page resume: 280–750 words)
  const wordCount = resumeText.split(/\s+/).filter(Boolean).length;
  let lengthDensity = 100;
  if (wordCount < 160) {
    lengthDensity = clamp((wordCount / 280) * 100);
    fixes.push({
      section: "Overall length",
      issue: `Resume is sparse (${wordCount} words)`,
      suggestion:
        "Aim for 300–650 concise words covering experience impact, projects, and technical stack.",
    });
  } else if (wordCount < 280) {
    lengthDensity = clamp(65 + ((wordCount - 160) / 120) * 35);
  } else if (wordCount > 850) {
    lengthDensity = clamp(100 - Math.min(45, (wordCount - 850) / 10));
    fixes.push({
      section: "Overall length",
      issue: `Resume is dense (${wordCount} words)`,
      suggestion:
        "Trim older or repetitive bullets to stay tight and scannable on 1–2 pages.",
    });
  }

  // 6. Contact Info Completeness
  let contactScore = 0;
  if (resumeData.personalInfo.fullName.trim()) contactScore += 25;
  if (resumeData.personalInfo.role.trim()) contactScore += 15;
  if (/@/.test(resumeData.personalInfo.email.trim())) contactScore += 25;
  if (resumeData.personalInfo.phone.trim() || resumeData.personalInfo.location.trim()) {
    contactScore += 15;
  }
  if (
    resumeData.personalInfo.linkedin.trim() ||
    resumeData.personalInfo.github.trim() ||
    resumeData.personalInfo.portfolio.trim()
  ) {
    contactScore += 20;
  }
  const contactInfo = clamp(contactScore);

  if (contactInfo < 80) {
    fixes.push({
      section: "Profile",
      issue: "Incomplete contact or professional links",
      suggestion:
        "Include your full name, target role, valid email, location, and GitHub or LinkedIn URL.",
    });
  }

  // 7. Risky Formatting Checks
  let formattingSafety = 100;
  if (longBulletCount > 0) {
    formattingSafety -= Math.min(24, longBulletCount * 8);
    fixes.push({
      section: "Formatting",
      issue: `${longBulletCount} bullet${longBulletCount === 1 ? "" : "s"} exceed 38 words`,
      suggestion:
        "Split long paragraph-style bullets into tight 1–2 line impact statements.",
    });
  }
  const missingDatesCount = resumeData.experience.filter(
    (e) => !e.startDate.trim() || !e.endDate.trim()
  ).length;
  if (missingDatesCount > 0) {
    formattingSafety -= Math.min(20, missingDatesCount * 10);
    fixes.push({
      section: "Experience",
      issue: `${missingDatesCount} role${missingDatesCount === 1 ? "" : "s"} missing start or end dates`,
      suggestion:
        "Add consistent month/year ranges on every role so ATS timeline parsers stay accurate.",
    });
  }
  const emptyBulletsCount = resumeData.experience.reduce(
    (acc, exp) => acc + exp.bullets.filter((b) => !b.trim()).length,
    0
  );
  if (emptyBulletsCount > 0) {
    formattingSafety -= Math.min(15, emptyBulletsCount * 5);
  }
  if (/data:[a-z0-9/+.-]+;base64,/i.test(resumeText)) {
    formattingSafety -= 25;
  }
  formattingSafety = clamp(formattingSafety);

  // Aggregate Sub-scores & Weighted Deterministic Overall Score
  const keywordScore = keywordMatch;
  const formattingScore = clamp(
    sectionCompleteness * 0.35 +
      formattingSafety * 0.35 +
      contactInfo * 0.15 +
      lengthDensity * 0.15
  );
  const impactScore = clamp(quantifiedBullets * 0.6 + actionVerbs * 0.4);

  const score = clamp(
    keywordMatch * 0.38 +
      impactScore * 0.27 +
      sectionCompleteness * 0.12 +
      formattingSafety * 0.1 +
      lengthDensity * 0.07 +
      contactInfo * 0.06
  );

  return {
    score,
    keywordScore,
    formattingScore,
    impactScore,
    breakdown: {
      keywordMatch,
      sectionCompleteness,
      quantifiedBullets,
      actionVerbs,
      lengthDensity,
      contactInfo,
      formattingSafety,
    },
    matchedKeywords: matchedKeywords.slice(0, 20),
    missingKeywords: missingKeywords.slice(0, 10),
    wordCount,
    quantifiedBulletRatio: Number(quantifiedBulletRatio.toFixed(2)),
    fixes: fixes.slice(0, 6),
  };
}

/**
 * Blends deterministic rule-based ATS analysis (60%) with Gemini semantic gap
 * analysis (40%) so scores stay reproducible, transparent, and resilient to LLM drift.
 */
export function blendHybridAtsScore(
  deterministic: DeterministicAtsResult,
  semantic: SemanticAtsInput | null
): HybridAtsResult {
  if (!semantic) {
    return {
      score: deterministic.score,
      deterministicScore: deterministic.score,
      semanticScore: deterministic.score,
      keywordScore: deterministic.keywordScore,
      formattingScore: deterministic.formattingScore,
      impactScore: deterministic.impactScore,
      breakdown: deterministic.breakdown,
      matchedKeywords: deterministic.matchedKeywords,
      missingKeywords: deterministic.missingKeywords,
      fixes: deterministic.fixes,
    };
  }

  const dedupeStrings = (primary: string[], secondary: string[], max: number) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of [...primary, ...secondary]) {
      const clean = item.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
      if (out.length >= max) break;
    }
    return out;
  };

  const matchedKeywords = dedupeStrings(
    deterministic.matchedKeywords,
    semantic.matchedKeywords,
    20
  );
  const matchedLower = new Set(matchedKeywords.map((k) => k.toLowerCase()));
  const missingKeywords = dedupeStrings(
    deterministic.missingKeywords,
    semantic.missingKeywords,
    10
  ).filter((k) => !matchedLower.has(k.toLowerCase()));

  const fixes: DeterministicFix[] = [];
  const seenFixKey = new Set<string>();
  for (const fix of [...semantic.fixes, ...deterministic.fixes]) {
    const key = `${fix.section.toLowerCase()}::${fix.issue.toLowerCase().slice(0, 40)}`;
    if (seenFixKey.has(key)) continue;
    seenFixKey.add(key);
    fixes.push(fix);
    if (fixes.length >= 6) break;
  }

  return {
    score: clamp(deterministic.score * 0.6 + semantic.score * 0.4),
    deterministicScore: deterministic.score,
    semanticScore: clamp(semantic.score),
    keywordScore: clamp(
      deterministic.keywordScore * 0.6 + semantic.keywordScore * 0.4
    ),
    formattingScore: clamp(
      deterministic.formattingScore * 0.6 + semantic.formattingScore * 0.4
    ),
    impactScore: clamp(
      deterministic.impactScore * 0.6 + semantic.impactScore * 0.4
    ),
    breakdown: deterministic.breakdown,
    matchedKeywords,
    missingKeywords,
    fixes,
  };
}
