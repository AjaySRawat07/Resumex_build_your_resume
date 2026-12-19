import type { ResumeData } from "@/types/resume";

export interface RecommendedRole {
  id: string;
  title: string;
  matchScore: number;
  summary: string;
  matchedSkills: string[];
  targetJobDescription: string;
}

interface SkillTerm {
  label: string;
  aliases: readonly string[];
}

interface RoleBlueprint {
  id: string;
  title: string;
  coreSkills: readonly SkillTerm[];
  secondarySkills: readonly SkillTerm[];
  roleHints: readonly RegExp[];
  strengthPrompt: string;
  targetJobDescription: string;
}

const ROLE_BLUEPRINTS: readonly RoleBlueprint[] = [
  {
    id: "frontend-developer",
    title: "Frontend Developer",
    coreSkills: [
      { label: "React", aliases: ["react", "reactjs", "react.js"] },
      { label: "Next.js", aliases: ["next.js", "nextjs"] },
      { label: "TypeScript", aliases: ["typescript", "ts"] },
      { label: "JavaScript", aliases: ["javascript", "es6"] },
      {
        label: "Tailwind CSS",
        aliases: ["tailwind", "tailwindcss", "tailwind css"],
      },
      { label: "HTML/CSS", aliases: ["html", "html5", "css", "css3"] },
      { label: "Angular", aliases: ["angular", "angularjs"] },
      { label: "Vue.js", aliases: ["vue", "vue.js", "vuejs"] },
    ],
    secondarySkills: [
      { label: "Redux", aliases: ["redux", "redux toolkit"] },
      { label: "Zustand", aliases: ["zustand"] },
      {
        label: "Accessibility",
        aliases: ["accessibility", "wcag", "a11y", "aria"],
      },
      {
        label: "Performance",
        aliases: ["core web vitals", "lighthouse", "ssr", "performance"],
      },
      { label: "Playwright", aliases: ["playwright", "cypress", "jest"] },
      { label: "REST APIs", aliases: ["rest", "graphql", "api"] },
    ],
    roleHints: [
      /\bfront[\s-]?end\b/i,
      /\bui\b/i,
      /\bweb\s+app/i,
      /\bcomponent/i,
    ],
    strengthPrompt:
      "Highlighting UI architecture, responsive performance, and component reusability will strengthen your fit for frontend roles.",
    targetJobDescription:
      "Frontend Developer responsible for building responsive, accessible web applications with React, Next.js, TypeScript, JavaScript, and modern CSS (Tailwind CSS). Collaborate with design and backend teams to integrate REST/GraphQL APIs, optimize Core Web Vitals and rendering performance, maintain reusable component libraries, and write automated Jest and Playwright tests.",
  },
  {
    id: "backend-developer",
    title: "Backend Developer",
    coreSkills: [
      { label: "Node.js", aliases: ["node.js", "nodejs", "node"] },
      { label: "Express.js", aliases: ["express", "express.js", "expressjs"] },
      { label: "Python", aliases: ["python", "fastapi", "django", "flask"] },
      { label: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"] },
      { label: "MongoDB", aliases: ["mongodb", "mongo"] },
      {
        label: "REST APIs",
        aliases: ["rest", "restful", "rest api", "rest apis", "api", "apis"],
      },
      { label: "Java", aliases: ["java", "spring", "spring boot"] },
      { label: "Go", aliases: ["golang", "go lang"] },
    ],
    secondarySkills: [
      { label: "SQL", aliases: ["sql", "mysql", "prisma", "orm"] },
      { label: "Redis", aliases: ["redis", "caching", "upstash"] },
      { label: "GraphQL", aliases: ["graphql"] },
      {
        label: "Microservices",
        aliases: ["microservices", "distributed systems", "system design"],
      },
      { label: "Docker", aliases: ["docker", "containers"] },
      { label: "Authentication", aliases: ["oauth", "jwt", "auth", "rbac"] },
    ],
    roleHints: [/\bback[\s-]?end\b/i, /\bapi/i, /\bdatabase/i, /\bserver/i],
    strengthPrompt:
      "Emphasizing API reliability, database query optimization, and service scalability makes your profile stand out for backend teams.",
    targetJobDescription:
      "Backend Developer to design and maintain scalable APIs, data models, and backend services using Node.js, Express.js, Python, Java, or Go with PostgreSQL, MongoDB, and Redis. Own authentication, database indexing, third-party integrations, observability, automated integration testing, and production reliability.",
  },
  {
    id: "full-stack-developer",
    title: "Full Stack Developer",
    coreSkills: [
      { label: "React", aliases: ["react", "reactjs", "react.js"] },
      { label: "Next.js", aliases: ["next.js", "nextjs"] },
      { label: "Node.js", aliases: ["node.js", "nodejs", "node"] },
      { label: "TypeScript", aliases: ["typescript", "javascript"] },
      {
        label: "PostgreSQL",
        aliases: ["postgresql", "postgres", "mongodb", "sql", "mysql"],
      },
      {
        label: "REST APIs",
        aliases: ["rest", "restful", "api", "apis", "graphql"],
      },
    ],
    secondarySkills: [
      {
        label: "Express.js",
        aliases: ["express", "express.js", "fastapi", "prisma", "supabase"],
      },
      { label: "Docker", aliases: ["docker", "ci/cd", "github actions"] },
      { label: "Git", aliases: ["git", "github", "gitlab"] },
      {
        label: "Testing",
        aliases: ["jest", "playwright", "unit testing", "e2e", "testing"],
      },
      { label: "Cloud", aliases: ["aws", "vercel", "gcp", "azure"] },
    ],
    roleHints: [
      /\bfull[\s-]?stack\b/i,
      /\bmern\b/i,
      /\bend[\s-]?to[\s-]?end\b/i,
    ],
    strengthPrompt:
      "Your ability to ship across both client interfaces and server-side data layers maps well to fast-moving product engineering teams.",
    targetJobDescription:
      "Full Stack Developer to build and ship end-to-end web features across React/Next.js frontend interfaces and Node.js/Python backend services. Design relational and NoSQL data models (PostgreSQL/MongoDB), build reliable REST APIs, write automated tests, manage CI/CD deployments, and collaborate closely with product and design.",
  },
  {
    id: "devops-engineer",
    title: "DevOps Engineer",
    coreSkills: [
      {
        label: "Docker",
        aliases: ["docker", "containers", "containerization"],
      },
      {
        label: "CI/CD",
        aliases: ["ci/cd", "cicd", "github actions", "jenkins", "gitlab ci"],
      },
      { label: "Kubernetes", aliases: ["kubernetes", "k8s", "helm"] },
      {
        label: "AWS",
        aliases: [
          "aws",
          "amazon web services",
          "ec2",
          "s3",
          "ecs",
          "eks",
          "lambda",
        ],
      },
      {
        label: "Terraform",
        aliases: ["terraform", "iac", "infrastructure as code", "ansible"],
      },
      { label: "Linux", aliases: ["linux", "unix", "bash", "shell"] },
    ],
    secondarySkills: [
      {
        label: "Observability",
        aliases: [
          "prometheus",
          "grafana",
          "datadog",
          "opentelemetry",
          "monitoring",
        ],
      },
      { label: "GCP", aliases: ["gcp", "google cloud", "azure"] },
      { label: "Nginx", aliases: ["nginx", "reverse proxy", "load balancer"] },
      { label: "Git", aliases: ["git", "github", "gitlab"] },
      { label: "Python", aliases: ["python", "go", "golang"] },
    ],
    roleHints: [
      /\bdevops\b/i,
      /\bsre\b/i,
      /\bci\/cd\b/i,
      /\bgithub\s+actions\b/i,
      /\bdeployment/i,
      /\binfrastructure\b/i,
    ],
    strengthPrompt:
      "Highlighting deployment automation, container orchestration, and uptime metrics directly aligns with DevOps and SRE teams.",
    targetJobDescription:
      "DevOps Engineer to automate CI/CD pipelines (GitHub Actions), containerize services with Docker and Kubernetes, and provision cloud infrastructure on AWS/GCP using Terraform and Linux scripting. Improve deployment velocity, observability (Prometheus, Grafana, OpenTelemetry), incident response, and security hardening.",
  },
  {
    id: "ai-ml-engineer",
    title: "AI / ML Engineer",
    coreSkills: [
      { label: "Python", aliases: ["python"] },
      {
        label: "Generative AI",
        aliases: [
          "generative ai",
          "genai",
          "llm",
          "llms",
          "gemini",
          "openai",
          "rag",
        ],
      },
      {
        label: "Machine Learning",
        aliases: [
          "machine learning",
          "ml",
          "pytorch",
          "tensorflow",
          "scikit-learn",
        ],
      },
      {
        label: "Prompt Engineering",
        aliases: ["prompt", "langchain", "embeddings", "vector"],
      },
      { label: "FastAPI", aliases: ["fastapi"] },
    ],
    secondarySkills: [
      { label: "TypeScript", aliases: ["typescript"] },
      {
        label: "Evaluations",
        aliases: ["eval", "evals", "benchmark", "grounding", "validation"],
      },
      { label: "Docker", aliases: ["docker", "aws", "gcp"] },
      { label: "SQL", aliases: ["sql", "postgresql", "redis"] },
    ],
    roleHints: [
      /\bai\b/i,
      /\bllm\b/i,
      /\bmachine\s+learning\b/i,
      /\bgemini\b/i,
      /\bopenai\b/i,
    ],
    strengthPrompt:
      "Showcasing evaluation harnesses, latency/accuracy trade-offs, and grounded production AI workflows strengthens AI Engineer applications.",
    targetJobDescription:
      "AI / ML Engineer to build production LLM and machine learning features using Python, FastAPI or TypeScript, structured outputs, RAG pipelines, and automated evaluation suites. Optimize model latency, reliability, safety guardrails, and observability in production.",
  },
  {
    id: "qa-automation-engineer",
    title: "QA Automation Engineer",
    coreSkills: [
      { label: "Playwright", aliases: ["playwright"] },
      { label: "Jest", aliases: ["jest", "react testing library", "vitest"] },
      { label: "Cypress", aliases: ["cypress", "selenium"] },
      {
        label: "Automated Testing",
        aliases: [
          "automated testing",
          "e2e",
          "end-to-end",
          "unit testing",
          "integration testing",
          "tdd",
        ],
      },
      { label: "CI/CD", aliases: ["ci/cd", "github actions", "jenkins"] },
    ],
    secondarySkills: [
      { label: "TypeScript", aliases: ["typescript", "javascript", "python"] },
      { label: "REST APIs", aliases: ["rest", "api", "postman"] },
      { label: "Accessibility", aliases: ["accessibility", "axe", "wcag"] },
      { label: "Docker", aliases: ["docker", "git"] },
    ],
    roleHints: [/\bqa\b/i, /\btest/i, /\bautomation\b/i, /\bquality\b/i],
    strengthPrompt:
      "Quantifying defect prevention, CI test runtime reductions, and end-to-end coverage appeals strongly to QA and SDET hiring managers.",
    targetJobDescription:
      "QA Automation Engineer (SDET) to architect and maintain reliable automated E2E, integration, and API test suites using Playwright, Cypress, Jest, and TypeScript/Python. Integrate test gates into CI/CD pipelines, track flake rates, and verify accessibility and performance regressions.",
  },
  {
    id: "data-engineer",
    title: "Data Engineer",
    coreSkills: [
      { label: "Python", aliases: ["python"] },
      {
        label: "SQL",
        aliases: ["sql", "postgresql", "mysql", "bigquery", "snowflake"],
      },
      {
        label: "ETL / Data Pipelines",
        aliases: [
          "etl",
          "elt",
          "data pipeline",
          "data pipelines",
          "airflow",
          "dbt",
          "spark",
          "pyspark",
          "kafka",
        ],
      },
      { label: "Cloud", aliases: ["aws", "gcp", "azure", "s3"] },
      { label: "Docker", aliases: ["docker", "kubernetes"] },
    ],
    secondarySkills: [
      { label: "Redis", aliases: ["redis", "mongodb"] },
      {
        label: "Data Modeling",
        aliases: ["data model", "data models", "warehouse", "schema"],
      },
      { label: "CI/CD", aliases: ["ci/cd", "git", "linux"] },
    ],
    roleHints: [
      /\bdata\s+engineer/i,
      /\bdata\s+pipeline/i,
      /\betl\b/i,
      /\bwarehouse/i,
    ],
    strengthPrompt:
      "Emphasizing data throughput, schema reliability, and query performance positions you cleanly for Data Engineering roles.",
    targetJobDescription:
      "Data Engineer to design and operate reliable ETL/ELT pipelines, relational and analytical data models, and warehouse schemas using Python, SQL, PostgreSQL, Airflow/dbt/Spark, and cloud services (AWS/GCP). Ensure data quality monitoring, schema governance, and cost-effective query performance.",
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    coreSkills: [
      { label: "SQL", aliases: ["sql", "postgresql", "mysql"] },
      { label: "Python", aliases: ["python", "pandas", "numpy"] },
      {
        label: "Data Visualization",
        aliases: [
          "tableau",
          "power bi",
          "powerbi",
          "looker",
          "dashboard",
          "visualization",
        ],
      },
      {
        label: "Analytics",
        aliases: [
          "analytics",
          "kpi",
          "metrics",
          "reporting",
          "a/b testing",
          "experimentation",
        ],
      },
      { label: "Excel", aliases: ["excel", "spreadsheets"] },
    ],
    secondarySkills: [
      {
        label: "Product Metrics",
        aliases: ["conversion", "retention", "funnel", "stakeholder"],
      },
      {
        label: "Statistics",
        aliases: ["statistics", "regression", "forecasting"],
      },
    ],
    roleHints: [/\banalyst\b/i, /\banalytics\b/i, /\bbi\b/i, /\bdashboard/i],
    strengthPrompt:
      "Connecting dashboards and SQL analyses directly to business decisions and measurable KPIs strengthens Data Analyst applications.",
    targetJobDescription:
      "Data Analyst to translate product and business questions into SQL queries, Python analyses, and interactive dashboards (Tableau, Power BI, Looker). Define KPIs, analyze A/B tests, uncover retention and revenue drivers, and present clear recommendations to cross-functional stakeholders.",
  },
  {
    id: "mobile-developer",
    title: "Mobile App Developer",
    coreSkills: [
      { label: "React Native", aliases: ["react native", "expo"] },
      { label: "Flutter", aliases: ["flutter", "dart"] },
      { label: "iOS / Swift", aliases: ["swift", "ios", "swiftui"] },
      { label: "Android / Kotlin", aliases: ["kotlin", "android"] },
      { label: "TypeScript", aliases: ["typescript"] },
    ],
    secondarySkills: [
      { label: "REST APIs", aliases: ["rest", "graphql", "firebase", "api"] },
      {
        label: "Performance",
        aliases: ["offline", "animations", "performance", "app store"],
      },
    ],
    roleHints: [
      /\bmobile\b/i,
      /\bios\b/i,
      /\bandroid\b/i,
      /\breact\s+native\b/i,
      /\bflutter\b/i,
    ],
    strengthPrompt:
      "Highlighting app launch metrics, crash-free sessions, and smooth native integrations boosts fit for Mobile Engineering roles.",
    targetJobDescription:
      "Mobile App Developer to build high-performance cross-platform or native mobile experiences using React Native, Flutter, Swift, or Kotlin. Integrate REST/GraphQL APIs, manage offline state and push notifications, optimize frame rates, and ship reliable App Store / Play Store releases.",
  },
  {
    id: "product-manager",
    title: "Technical Product Manager",
    coreSkills: [
      {
        label: "Product Strategy",
        aliases: ["roadmap", "product strategy", "prd", "prioritization"],
      },
      {
        label: "Experimentation",
        aliases: [
          "a/b testing",
          "experimentation",
          "kpi",
          "metrics",
          "analytics",
        ],
      },
      {
        label: "Stakeholder Alignment",
        aliases: ["stakeholder", "cross-functional", "founders", "customers"],
      },
      { label: "Agile / Scrum", aliases: ["agile", "scrum", "sprint", "jira"] },
    ],
    secondarySkills: [
      { label: "SQL", aliases: ["sql", "data", "analytics"] },
      {
        label: "Technical Fluency",
        aliases: ["api", "apis", "system design", "web", "saas"],
      },
    ],
    roleHints: [
      /\bproduct\s+manager\b/i,
      /\broadmap\b/i,
      /\bstakeholder/i,
      /\bfeature/i,
    ],
    strengthPrompt:
      "Pairing customer discovery with clear product KPIs and engineering delivery ownership strengthens Technical PM applications.",
    targetJobDescription:
      "Technical Product Manager to define product roadmaps, write clear specs, and partner with engineering and design teams to ship high-impact web and API features. Use analytics, SQL, and A/B testing to prioritize initiatives and measure adoption, retention, and business outcomes.",
  },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(haystackLower: string, alias: string): boolean {
  const clean = alias.trim().toLowerCase();
  if (!clean) return false;
  if (clean.length <= 2 || /[+./#-]/.test(clean)) {
    const re = new RegExp(
      `(?:^|[^a-z0-9])${escapeRegExp(clean)}(?:$|[^a-z0-9])`,
      "i"
    );
    return re.test(haystackLower);
  }
  const re = new RegExp(`\\b${escapeRegExp(clean)}\\b`, "i");
  return re.test(haystackLower);
}

interface CandidateLine {
  text: string;
  isBullet: boolean;
}

function collectCandidateLines(
  resumeText: string,
  parsedResume?: ResumeData | null
): CandidateLine[] {
  const lines: CandidateLine[] = [];
  const seen = new Set<string>();
  const push = (text: string, isBullet: boolean) => {
    if (seen.has(text)) return;
    seen.add(text);
    lines.push({ text, isBullet });
  };

  if (parsedResume) {
    for (const exp of parsedResume.experience) {
      for (const b of exp.bullets) {
        if (b.trim().length >= 24) push(b.trim(), true);
      }
    }
    for (const proj of parsedResume.projects) {
      for (const b of proj.bullets) {
        if (b.trim().length >= 24) push(b.trim(), true);
      }
    }
    if (parsedResume.summary.trim().length >= 30) {
      push(parsedResume.summary.trim(), false);
    }
  }
  for (const raw of resumeText.split(/\n+/)) {
    const trimmed = raw.trim();
    const isBullet = /^[-•*▪◦]\s+/.test(trimmed);
    const clean = trimmed.replace(/^[-•*▪◦]\s*/, "").trim();
    if (clean.length >= 28 && clean.length <= 260) {
      push(clean, isBullet);
    }
  }
  return lines;
}

function isSkillListLine(line: string): boolean {
  if (/^(?:technical\s+)?skills\s*:/i.test(line)) return true;
  const commas = (line.match(/,/g) ?? []).length;
  const words = line.split(/\s+/).filter(Boolean).length;
  if (commas >= 4 && commas / Math.max(1, words) >= 0.32) return true;
  return false;
}

function findBestEvidenceSnippet(
  lines: readonly CandidateLine[],
  matchedAliases: readonly string[]
): string | null {
  if (lines.length === 0 || matchedAliases.length === 0) return null;
  let bestLine: string | null = null;
  let bestScore = 0;

  for (const { text: line, isBullet } of lines) {
    const lower = line.toLowerCase();
    // Skip contact headers and comma-separated skill lists when picking an achievement quote
    if (/@/.test(line) || isSkillListLine(line)) continue;
    let hits = 0;
    for (const alias of matchedAliases) {
      if (containsTerm(lower, alias)) hits += 1;
    }
    if (hits === 0) continue;
    const bulletBonus = isBullet ? 4 : 0;
    const actionBonus =
      /^(?:engineered|built|designed|developed|architected|led|automated|implemented|shipped|reduced|improved|optimized|created|maintained|owned)\b/i.test(
        line
      )
        ? 2
        : 0;
    const metricBonus = /\d/.test(line) ? 1 : 0;
    const score = hits * 2 + bulletBonus + actionBonus + metricBonus;
    if (score > bestScore) {
      bestScore = score;
      bestLine = line;
    }
  }

  if (!bestLine || bestScore === 0) return null;
  const trimmed = bestLine.replace(/\s+/g, " ").trim();
  if (trimmed.length <= 92) return trimmed;
  return trimmed.slice(0, 89).replace(/\s+\S*$/, "") + "...";
}

function formatSkillList(skills: readonly string[]): string {
  const top = skills.slice(0, 3);
  if (top.length === 0) return "";
  if (top.length === 1) return top[0];
  if (top.length === 2) return `${top[0]} and ${top[1]}`;
  return `${top[0]}, ${top[1]}, and ${top[2]}`;
}

/**
 * Computes up to `limit` evidence-grounded recommended roles directly from
 * the candidate's reviewed resume text (and parsed structured data if available).
 * Works deterministically even when AI is offline.
 */
export function computeMatchingRoles(
  resumeText: string,
  parsedResume?: ResumeData | null,
  limit = 4
): RecommendedRole[] {
  const combinedParts = [resumeText];
  if (parsedResume) {
    combinedParts.push(
      parsedResume.personalInfo.role,
      parsedResume.summary,
      ...parsedResume.skills.flatMap((g) => [g.category, ...g.items]),
      ...parsedResume.experience.flatMap((e) => [
        e.role,
        e.company,
        ...e.bullets,
      ]),
      ...parsedResume.projects.flatMap((p) => [
        p.name,
        p.techStack,
        ...p.bullets,
      ])
    );
  }
  const haystack = combinedParts.filter(Boolean).join("\n");
  const haystackLower = haystack.toLowerCase();
  const lines = collectCandidateLines(resumeText, parsedResume);
  const yearsMatch = haystack.match(/\b(\d+\+?)\s*(?:-\s*\d+\s*)?years?\b/i);

  const scored = ROLE_BLUEPRINTS.map((role) => {
    // A related framework is evidence for the role, not proof of another tool.
    const record = (label: string, alias: string) =>
      containsTerm(haystackLower, label)
        ? label
        : (haystack.match(
            new RegExp(
              `(?:^|[^a-z0-9])(${escapeRegExp(alias)})(?:$|[^a-z0-9])`,
              "i"
            )
          )?.[1] ?? alias);
    const coreMatched: string[] = [];
    const secondaryMatched: string[] = [];
    const matchedAliases: string[] = [];

    for (const term of role.coreSkills) {
      const hitAlias = term.aliases.find((a) => containsTerm(haystackLower, a));
      if (hitAlias) {
        coreMatched.push(record(term.label, hitAlias));
        matchedAliases.push(hitAlias);
      }
    }

    for (const term of role.secondarySkills) {
      const hitAlias = term.aliases.find((a) => containsTerm(haystackLower, a));
      if (hitAlias) {
        secondaryMatched.push(record(term.label, hitAlias));
        matchedAliases.push(hitAlias);
      }
    }

    const hintHits = role.roleHints.filter((re) => re.test(haystack)).length;
    const allMatched = [...new Set([...coreMatched, ...secondaryMatched])];

    // Calibrated match score: realistic 42–94% range based on concrete evidence
    const coreRatio = Math.min(
      1,
      coreMatched.length / Math.min(4, role.coreSkills.length)
    );
    const secondaryRatio = Math.min(
      1,
      secondaryMatched.length / Math.min(3, role.secondarySkills.length)
    );
    const hintBonus = Math.min(1, hintHits / 2);

    const rawScore = 38 + coreRatio * 38 + secondaryRatio * 12 + hintBonus * 8;
    const matchScore = Math.max(40, Math.min(95, Math.round(rawScore)));

    const evidence = findBestEvidenceSnippet(lines, matchedAliases);
    const skillText = formatSkillList(allMatched);

    let summary = "";
    if (allMatched.length > 0 && evidence) {
      summary = `Your experience with ${skillText} aligns closely with ${role.title} expectations, demonstrated by "${evidence}". ${role.strengthPrompt}`;
    } else if (allMatched.length > 0) {
      const yearsPrefix =
        yearsMatch && role.id === "full-stack-developer"
          ? `With ${yearsMatch[1]} years of experience noted on your resume and `
          : "Your background in ";
      summary = `${yearsPrefix}${skillText} gives you a strong foundation for ${role.title} openings. ${role.strengthPrompt}`;
    } else {
      summary = `Based on the transferable engineering and delivery experience in your resume, ${role.title} is an adjacent track worth exploring. ${role.strengthPrompt}`;
    }

    return {
      role: {
        id: role.id,
        title: role.title,
        matchScore,
        summary,
        matchedSkills: allMatched.slice(0, 6),
        targetJobDescription: role.targetJobDescription,
      },
      supported:
        coreMatched.length > 0 && (allMatched.length > 1 || hintHits > 0),
      rankWeight:
        coreMatched.length * 3 + secondaryMatched.length + hintHits * 2,
    };
  });

  scored.sort(
    (a, b) =>
      b.rankWeight - a.rankWeight ||
      b.role.matchScore - a.role.matchScore ||
      a.role.title.localeCompare(b.role.title)
  );

  return scored
    .filter((item) => item.supported)
    .slice(0, limit)
    .map((item) => item.role);
}

export interface AiRecommendedRoleInput {
  title: string;
  matchScore: number;
  summary: string;
  matchedSkills?: string[];
}

/**
 * Merges optional AI-generated role recommendations with deterministic matches
 * so every role card always has a grounded summary, realistic clamped score,
 * and a concrete benchmark JD for 1-click role evaluation.
 */
export function mergeRecommendedRoles(
  deterministic: readonly RecommendedRole[],
  aiRoles?: readonly AiRecommendedRoleInput[] | null,
  limit = 4,
  sourceText?: string
): RecommendedRole[] {
  if (!aiRoles || aiRoles.length === 0) {
    return deterministic.slice(0, limit);
  }

  const byTitle = new Map<string, RecommendedRole>();
  for (const item of deterministic) {
    byTitle.set(item.title.toLowerCase(), item);
  }

  const merged: RecommendedRole[] = [];
  const seen = new Set<string>();

  for (const ai of aiRoles) {
    const cleanTitle = ai.title.trim().slice(0, 60);
    const cleanSummary = ai.summary.trim().slice(0, 360);
    if (!cleanTitle || cleanSummary.length < 24) continue;
    const key = cleanTitle.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const existing =
      byTitle.get(key) ??
      ROLE_BLUEPRINTS.find(
        (b) =>
          b.title.toLowerCase().includes(key) ||
          key.includes(b.title.toLowerCase())
      );

    const matchedDet = byTitle.get(key);
    const clampedAiScore = Math.max(
      35,
      Math.min(
        98,
        Math.round(Number.isFinite(ai.matchScore) ? ai.matchScore : 72)
      )
    );
    const blendedScore = matchedDet
      ? Math.round(matchedDet.matchScore * 0.6 + clampedAiScore * 0.4)
      : clampedAiScore;

    const cleanSkills = (ai.matchedSkills ?? [])
      .map((s) => s.trim().slice(0, 40))
      .filter(
        (s) => s && (!sourceText || containsTerm(sourceText.toLowerCase(), s))
      )
      .slice(0, 6);
    if (sourceText && !matchedDet && !cleanSkills.length) continue;

    const fallbackJd =
      matchedDet?.targetJobDescription ??
      (existing && "targetJobDescription" in existing
        ? existing.targetJobDescription
        : `${cleanTitle} role requiring strong hands-on delivery across ${
            cleanSkills.length > 0
              ? cleanSkills.join(", ")
              : "core engineering skills"
          }, collaborating with cross-functional teams, shipping reliable production systems, and owning measurable outcomes.`);

    merged.push({
      id:
        matchedDet?.id ??
        cleanTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, ""),
      title: cleanTitle,
      matchScore: blendedScore,
      summary:
        sourceText && cleanSkills.length !== ai.matchedSkills?.length
          ? (matchedDet?.summary ??
            `Your resume mentions ${formatSkillList(cleanSkills)}. Compare these skills with a sample ${cleanTitle} posting.`)
          : cleanSummary,
      matchedSkills:
        cleanSkills.length > 0
          ? cleanSkills
          : (matchedDet?.matchedSkills ?? []),
      targetJobDescription: fallbackJd,
    });

    if (merged.length >= limit) break;
  }

  for (const det of deterministic) {
    if (merged.length >= limit) break;
    if (seen.has(det.title.toLowerCase())) continue;
    seen.add(det.title.toLowerCase());
    merged.push(det);
  }

  return merged.slice(0, limit);
}
