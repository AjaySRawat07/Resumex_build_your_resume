import type { AtsAnalysisResult } from "@/actions/ai";
import type { ResumeData } from "@/types/resume";

export interface FixBulletTarget {
  section: "experience" | "projects";
  itemId: string;
  bulletIndex: number;
  text: string;
  roleOrProject: string;
}

export interface LiveKeywordSummary {
  hasJobDescription: boolean;
  matched: string[];
  missing: string[];
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

const CANONICAL_KEYWORDS: ReadonlyArray<{
  canonical: string;
  aliases: readonly string[];
}> = [
  { canonical: "TypeScript", aliases: ["typescript", "ts"] },
  { canonical: "JavaScript", aliases: ["javascript", "js", "es6"] },
  { canonical: "React", aliases: ["react", "reactjs", "react.js"] },
  { canonical: "Next.js", aliases: ["next.js", "nextjs"] },
  { canonical: "Node.js", aliases: ["node.js", "nodejs"] },
  { canonical: "Python", aliases: ["python"] },
  { canonical: "FastAPI", aliases: ["fastapi", "fast api"] },
  { canonical: "Express", aliases: ["express", "expressjs"] },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres"] },
  { canonical: "MongoDB", aliases: ["mongodb", "mongo"] },
  { canonical: "SQL", aliases: ["sql"] },
  { canonical: "Redis", aliases: ["redis", "upstash"] },
  { canonical: "Prisma", aliases: ["prisma"] },
  { canonical: "Supabase", aliases: ["supabase"] },
  { canonical: "GraphQL", aliases: ["graphql"] },
  { canonical: "REST APIs", aliases: ["rest", "restful", "rest api", "rest apis"] },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { canonical: "Playwright", aliases: ["playwright"] },
  { canonical: "Jest", aliases: ["jest", "react testing library"] },
  { canonical: "CI/CD", aliases: ["ci/cd", "cicd", "github actions"] },
  { canonical: "Docker", aliases: ["docker", "containers"] },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { canonical: "AWS", aliases: ["aws", "amazon web services"] },
  { canonical: "GCP", aliases: ["gcp", "google cloud"] },
  { canonical: "Azure", aliases: ["azure"] },
  { canonical: "Terraform", aliases: ["terraform"] },
  { canonical: "Linux", aliases: ["linux"] },
  { canonical: "Git", aliases: ["git", "github"] },
  { canonical: "Generative AI", aliases: ["generative ai", "genai", "llm", "llms", "gemini", "openai", "rag"] },
  { canonical: "Machine Learning", aliases: ["machine learning", "pytorch", "tensorflow"] },
  { canonical: "Accessibility", aliases: ["accessibility", "wcag", "a11y", "aria"] },
  { canonical: "System Design", aliases: ["system design", "distributed systems", "microservices"] },
  { canonical: "Observability", aliases: ["observability", "opentelemetry", "datadog", "prometheus", "grafana"] },
  { canonical: "Performance", aliases: ["performance", "core web vitals", "caching", "latency"] },
  { canonical: "Java", aliases: ["java", "spring boot"] },
  { canonical: "Go", aliases: ["golang"] },
  { canonical: "Agile", aliases: ["agile", "scrum"] },
];

const STOP_WORDS = new Set([
  "about", "across", "after", "also", "and", "any", "are", "being", "both",
  "build", "building", "built", "can", "candidate", "clean", "code",
  "collaborate", "company", "complex", "core", "create", "cross", "customer",
  "data", "day", "deliver", "design", "develop", "developer", "development",
  "drive", "each", "end", "engineer", "engineering", "engineers", "ensure",
  "environment", "experience", "experienced", "fast", "feature", "features",
  "for", "from", "full", "good", "great", "have", "help", "high", "hiring",
  "ideal", "impact", "including", "into", "job", "join", "knowledge", "large",
  "lead", "leading", "level", "looking", "maintain", "make", "modern", "more",
  "must", "need", "new", "not", "our", "out", "over", "own", "partner",
  "people", "platform", "plus", "position", "preferred", "product", "production",
  "projects", "proven", "quality", "real", "related", "reliable", "remote",
  "required", "requirements", "requiring", "responsibilities", "role", "scale",
  "scalable", "seeking", "senior", "services", "shipping", "skills", "software",
  "solutions", "stack", "strong", "support", "system", "systems", "team",
  "teams", "technical", "technologies", "technology", "that", "the", "their",
  "them", "they", "this", "through", "time", "tools", "using", "very", "web",
  "well", "what", "when", "where", "which", "while", "who", "will", "with",
  "within", "work", "working", "world", "write", "writing", "years", "you",
  "your",
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsKeyword(haystackLower: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  if (clean.length <= 2 || /[+./#]/.test(clean)) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(clean)}(?:$|[^a-z0-9])`, "i");
    return re.test(haystackLower);
  }
  const re = new RegExp(`\\b${escapeRegExp(clean)}\\b`, "i");
  return re.test(haystackLower);
}

function flattenResumeForMatch(data: ResumeData): string {
  const chunks: string[] = [
    data.personalInfo.role,
    data.summary,
    ...data.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...data.projects.flatMap((p) => [p.name, p.techStack, ...p.bullets]),
    ...data.education.flatMap((ed) => [ed.degree, ed.field]),
    ...data.skills.flatMap((s) => [s.category, ...s.items]),
  ];
  return chunks.filter(Boolean).join("\n").toLowerCase();
}

/**
 * Computes live matched vs missing JD keywords directly on the client with zero
 * network calls, merging any AI ATS scan keywords when present.
 */
export function analyzeLiveKeywords(
  data: ResumeData,
  jobDescription: string,
  atsFeedback?: AtsAnalysisResult | null
): LiveKeywordSummary {
  const jdClean = jobDescription.replace(/<[^>]+>/g, " ").trim();
  const hasJobDescription = jdClean.length >= 15;
  const resumeLower = flattenResumeForMatch(data);

  if (!hasJobDescription && !atsFeedback) {
    return { hasJobDescription: false, matched: [], missing: [] };
  }

  const jdLower = jdClean.toLowerCase();
  const matched = new Set<string>();
  const missing = new Set<string>();

  for (const entry of CANONICAL_KEYWORDS) {
    if (entry.aliases.some((alias) => containsKeyword(jdLower, alias))) {
      const hit = entry.aliases.some((alias) => containsKeyword(resumeLower, alias));
      if (hit) matched.add(entry.canonical);
      else missing.add(entry.canonical);
    }
  }

  // Merge keywords returned by AI ATS match if available
  const aiKeywords = [
    ...(atsFeedback?.matchedKeywords ?? []),
    ...(atsFeedback?.missingKeywords ?? []),
  ];
  for (const kw of aiKeywords) {
    const trimmed = kw.trim();
    if (!trimmed) continue;
    const alreadySeen =
      Array.from(matched).some((m) => m.toLowerCase() === trimmed.toLowerCase()) ||
      Array.from(missing).some((m) => m.toLowerCase() === trimmed.toLowerCase());
    if (alreadySeen) continue;

    if (containsKeyword(resumeLower, trimmed)) {
      matched.add(trimmed);
    } else {
      missing.add(trimmed);
    }
  }

  // Fallback for niche JDs with few canonical tech keywords
  if (matched.size + missing.size < 4 && hasJobDescription) {
    const tokens = jdClean.match(/[A-Za-z][A-Za-z0-9.+#/-]{3,}/g) ?? [];
    for (const tok of tokens) {
      if (matched.size + missing.size >= 10) break;
      const lower = tok.toLowerCase();
      if (STOP_WORDS.has(lower)) continue;
      if (
        Array.from(matched).some((m) => m.toLowerCase() === lower) ||
        Array.from(missing).some((m) => m.toLowerCase() === lower)
      ) {
        continue;
      }
      if (containsKeyword(resumeLower, tok)) {
        matched.add(tok);
      } else {
        missing.add(tok);
      }
    }
  }

  return {
    hasJobDescription: hasJobDescription || Boolean(atsFeedback),
    matched: Array.from(matched).slice(0, 18),
    missing: Array.from(missing).slice(0, 18),
  };
}

/**
 * Splits a string into plain and highlighted segments for matched keywords
 * (longest-first, case-insensitive, zero HTML injection).
 */
export function tokenizeHighlightedText(
  text: string,
  matchedKeywords: readonly string[]
): HighlightSegment[] {
  if (!text || matchedKeywords.length === 0) {
    return [{ text, highlighted: false }];
  }

  // Expand canonical keywords into their matchable surface aliases too
  const terms = new Set<string>();
  for (const kw of matchedKeywords) {
    const trimmed = kw.trim();
    if (!trimmed) continue;
    terms.add(trimmed);
    const canonical = CANONICAL_KEYWORDS.find(
      (c) => c.canonical.toLowerCase() === trimmed.toLowerCase()
    );
    if (canonical) {
      for (const alias of canonical.aliases) {
        if (alias.length >= 2) terms.add(alias);
      }
    }
  }

  const sorted = Array.from(terms).sort((a, b) => b.length - a.length);
  if (sorted.length === 0) return [{ text, highlighted: false }];

  const pattern = sorted
    .map((t) => {
      const escaped = escapeRegExp(t);
      if (t.length <= 2 || /[+./#]/.test(t)) {
        return `(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`;
      }
      return `\\b${escaped}\\b`;
    })
    .join("|");

  const re = new RegExp(`(${pattern})`, "gi");
  const segments: HighlightSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(re)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ text: text.slice(lastIndex, idx), highlighted: false });
    }
    segments.push({ text: match[0], highlighted: true });
    lastIndex = idx + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlighted: false });
  }

  return segments.length > 0 ? segments : [{ text, highlighted: false }];
}

const WEAK_OPENER_RE =
  /^(worked on|helped|responsible for|assisted with|handled|made|did|duties included)\b/i;
const METRIC_RE = /\d+(?:[.,]\d+)?(?:\s*%|\+|x|k|m|b|ms|s\b|users?|clients?|hours?|days?)/i;

/**
 * Flags bullets that lack matched JD keywords, lack quantification, or start
 * with passive phrasing so the preview can surface a "Fix this" action.
 */
export function evaluateBulletNeedFix(
  bullet: string,
  matchedKeywords: readonly string[]
): { needsFix: boolean; reason: string } {
  const trimmed = bullet.trim();
  if (!trimmed) return { needsFix: false, reason: "" };

  const segments = tokenizeHighlightedText(trimmed, matchedKeywords);
  const hasKeywordHit = segments.some((s) => s.highlighted);
  const hasMetric = METRIC_RE.test(trimmed);
  const weakOpener = WEAK_OPENER_RE.test(trimmed);

  if (weakOpener) {
    return { needsFix: true, reason: "Weak opening verb" };
  }
  if (!hasKeywordHit && !hasMetric) {
    return { needsFix: true, reason: "No JD keyword or metric" };
  }
  if (!hasKeywordHit) {
    return { needsFix: true, reason: "Missing JD keywords" };
  }
  if (!hasMetric) {
    return { needsFix: true, reason: "Unquantified impact" };
  }
  return { needsFix: false, reason: "" };
}
