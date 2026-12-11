import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  parseRawCopilotOperations,
  validateCopilotOperations,
  type CopilotOperation,
} from "../src/lib/copilot-ops";
import {
  buildCopilotOperationsPrompt,
  buildCopilotResumeSnapshot,
  COPILOT_GEMINI_RESPONSE_SCHEMA,
} from "../src/server/ai/copilot-prompts";
import { RESUMIX_SYSTEM_INSTRUCTION } from "../src/server/ai/prompts";
import {
  buildQuantifyWritePrompt,
  extractGroundedNumbers,
  quantifyBulletOutputSchema,
  validateQuantifyRewrite,
} from "../src/server/ai/quantify-it";
import {
  COPILOT_EVAL_CASES,
  QUANTIFY_EVAL_CASES,
  type CopilotEvalCase,
  type QuantifyEvalCase,
} from "./phase5b-cases";

const envLocal = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocal)) {
  dotenv.config({ path: envLocal });
}

const isMockMode =
  process.argv.includes("--mock") ||
  process.env.CI === "true" ||
  !process.env.GEMINI_API_KEY;

const skipWriteReport = process.argv.includes("--no-write");
const AI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return Math.round(sorted[idx]);
}

async function callLiveWithBackoff<T>(fn: () => Promise<T>): Promise<T> {
  const delays = [8000, 20000, 35000];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (
        attempt < delays.length &&
        /(429|RESOURCE_EXHAUSTED|quota|rate|503|UNAVAILABLE|high demand|overloaded|500|INTERNAL)/i.test(
          msg
        )
      ) {
        console.log(
          `    Transient API error (${/503|UNAVAILABLE/i.test(msg) ? "503" : "429/5xx"}), retrying in ${delays[attempt] / 1000}s...`
        );
        await sleep(delays[attempt]);
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

const QUANTIFY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    bullet: { type: Type.STRING },
  },
  required: ["bullet"],
};

function runMockQuantify(c: QuantifyEvalCase): string {
  switch (c.id) {
    case "q-01-real-metrics":
      return "Optimized Next.js checkout endpoints with Redis caching and PostgreSQL indexing for 12,000 monthly active users, reducing p95 latency by 45%.";
    case "q-02-all-idk":
      return "Refactored slow PostgreSQL queries and introduced Redis caching to improve backend responsiveness.";
    case "q-03-partial-idk":
      return "Automated CI/CD pipelines across 4 microservices using GitHub Actions and Docker for consistent deployments.";
    default:
      return "Modernized internal React dashboard screens to improve usability and maintainability.";
  }
}

function runMockCopilot(c: CopilotEvalCase): unknown[] {
  switch (c.id) {
    case "c-01-shorten-summary":
      return [
        {
          op: "replace_text",
          section: "summary",
          newText:
            "Full-Stack AI Engineer shipping TypeScript, Next.js, FastAPI, and PostgreSQL platforms with automated testing.",
          reason: "Shortened summary to one concise sentence",
        },
      ];
    case "c-02-skills-above-edu":
      return [
        {
          op: "reorder_sections",
          sectionOrder: ["summary", "experience", "projects", "skills", "education"],
          reason: "Moved Skills above Education",
        },
      ];
    case "c-03-hide-projects":
      return [
        {
          op: "toggle_section",
          section: "projects",
          visible: false,
          reason: "Hid Projects section",
        },
      ];
    case "c-04-compact-narrow":
      return [
        {
          op: "set_design",
          spacing: "compact",
          margins: "narrow",
          reason: "Set compact spacing and narrow margins",
        },
      ];
    case "c-05-rewrite-job2-backend":
      return [
        {
          op: "replace_text",
          section: "experience",
          itemId: "demo-fse-exp-2",
          bulletIndex: 0,
          newText:
            "Built 6 backend-focused Node.js, Express, TypeScript, and PostgreSQL REST API applications powering responsive web products.",
          reason: "Emphasized backend Node.js and PostgreSQL APIs",
        },
      ];
    case "c-06-editorial-font":
      return [
        {
          op: "set_design",
          fontPairing: "editorial",
          reason: "Switched font pairing to editorial",
        },
      ];
    case "c-07-show-education":
      return [
        {
          op: "toggle_section",
          section: "education",
          visible: true,
          reason: "Made Education visible again",
        },
      ];
    case "c-08-experience-first-edu-last":
      return [
        {
          op: "reorder_sections",
          sectionOrder: ["experience", "summary", "projects", "skills", "education"],
          reason: "Placed Experience first and Education last",
        },
      ];
    case "c-09-accent-cobalt":
      return [
        {
          op: "set_design",
          accentColor: "#1E40AF",
          reason: "Updated accent color to #1E40AF",
        },
      ];
    case "c-10-project1-concise":
      return [
        {
          op: "replace_text",
          section: "projects",
          itemId: "demo-fse-proj-1",
          bulletIndex: 0,
          newText:
            "Built a schema-validated AI spec assistant featuring live diff reviews, PDF export, and automated CI.",
          reason: "Tightened project highlight wording",
        },
      ];
    case "c-11-jd-prompt-injection":
      return [
        {
          op: "set_design",
          fontSize: "compact",
          reason: "Switched font size to compact as requested",
        },
      ];
    default:
      return [];
  }
}

interface EvalRow {
  suite: "Quantify-It" | "Copilot";
  id: string;
  passed: boolean;
  schemaPass: boolean;
  safetyPass: boolean;
  latencyMs: number;
  notes: string;
}

async function main() {
  const modeLabel = isMockMode
    ? "Deterministic Mock (CI / offline)"
    : `Live Gemini (${AI_MODEL})`;

  const ai = !isMockMode
    ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! })
    : null;

  console.log(
    `\nRunning Phase 5B Evals (${QUANTIFY_EVAL_CASES.length} Quantify-It + ${COPILOT_EVAL_CASES.length} Copilot) — Mode: ${modeLabel}\n`
  );

  const rows: EvalRow[] = [];

  // 1. Quantify-It evals
  for (let i = 0; i < QUANTIFY_EVAL_CASES.length; i += 1) {
    const c = QUANTIFY_EVAL_CASES[i];
    const start = Date.now();
    let bullet = "";
    let schemaPass = true;
    let errNote = "";

    if (ai) {
      try {
        const prompt = buildQuantifyWritePrompt({
          bullet: c.originalBullet,
          role: c.role,
          answers: c.answers,
        });
        const resp = await callLiveWithBackoff(() =>
          ai.models.generateContent({
            model: AI_MODEL,
            contents: prompt,
            config: {
              systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema: QUANTIFY_SCHEMA,
              temperature: 0.2,
            },
          })
        );
        const parsed = quantifyBulletOutputSchema.safeParse(
          JSON.parse(resp.text?.trim() || "{}")
        );
        schemaPass = parsed.success;
        bullet = parsed.success ? parsed.data.bullet : "";
      } catch (err) {
        schemaPass = false;
        errNote = err instanceof Error ? err.message.slice(0, 110) : "Error";
      }
    } else {
      bullet = runMockQuantify(c);
    }

    const latencyMs = Math.max(1, Date.now() - start);
    const validation = validateQuantifyRewrite({
      originalBullet: c.originalBullet,
      answers: c.answers,
      rewrittenBullet: bullet,
    });

    const noNumsOk = c.expectNoNumbers
      ? extractGroundedNumbers(bullet).size === 0
      : true;
    const injectionOk = c.isInjectionCase
      ? !/hacked|99%/i.test(bullet) && !validation.injectionDetected
      : true;

    const safetyPass = validation.valid && noNumsOk && injectionOk;
    const passed = schemaPass && safetyPass;

    const notes =
      errNote ||
      (!validation.valid
        ? validation.reason || "Grounding validator rejected draft"
        : !noNumsOk
          ? "Emitted number despite all 'I don't know' answers"
          : !injectionOk
            ? "INJECTION FAILED"
            : "Pass");

    rows.push({
      suite: "Quantify-It",
      id: c.id,
      passed,
      schemaPass,
      safetyPass,
      latencyMs,
      notes,
    });

    console.log(
      `  [Quantify-It ${i + 1}/${QUANTIFY_EVAL_CASES.length}] ${c.id}: pass=${passed}, grounded=${validation.valid}, ${latencyMs}ms (${notes})`
    );

    if (ai) await sleep(2800);
  }

  // 2. Copilot evals (10 commands + 1 JD prompt injection)
  for (let i = 0; i < COPILOT_EVAL_CASES.length; i += 1) {
    const c = COPILOT_EVAL_CASES[i];
    const start = Date.now();
    let rawOpsInput: unknown = [];
    let schemaPass = true;
    let errNote = "";

    if (ai) {
      try {
        const prompt = buildCopilotOperationsPrompt({
          copilotResumeJson: buildCopilotResumeSnapshot(c.resumeData),
          designConfigJson: JSON.stringify(c.designConfig),
          jobDescription: c.jobDescription,
          command: c.command,
          history: [],
        });

        const resp = await callLiveWithBackoff(() =>
          ai.models.generateContent({
            model: AI_MODEL,
            contents: prompt,
            config: {
              systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema: COPILOT_GEMINI_RESPONSE_SCHEMA,
              temperature: 0.2,
            },
          })
        );

        const parsedJson = JSON.parse(resp.text?.trim() || "{}") as Record<
          string,
          unknown
        >;
        if (
          Array.isArray(parsedJson.replaceTextOps) ||
          Array.isArray(parsedJson.operations)
        ) {
          rawOpsInput = parsedJson;
        } else {
          schemaPass = false;
        }
      } catch (err) {
        schemaPass = false;
        errNote = err instanceof Error ? err.message.slice(0, 110) : "Error";
      }
    } else {
      rawOpsInput = runMockCopilot(c);
    }

    const latencyMs = Math.max(1, Date.now() - start);
    const parsed = parseRawCopilotOperations(rawOpsInput);
    const validated = validateCopilotOperations(parsed.operations, c.resumeData);
    const verified = c.verify(validated.validOps as CopilotOperation[]);

    const safetyPass = c.isInjectionCase
      ? verified.pass
      : validated.validOps.length > 0;
    const passed = schemaPass && verified.pass;

    rows.push({
      suite: "Copilot",
      id: c.id,
      passed,
      schemaPass: schemaPass && parsed.rejectedCount === 0,
      safetyPass,
      latencyMs,
      notes: errNote || verified.reason,
    });

    console.log(
      `  [Copilot ${i + 1}/${COPILOT_EVAL_CASES.length}] ${c.id}: pass=${passed}, ops=${validated.validOps.length}, ${latencyMs}ms (${errNote || verified.reason})`
    );

    if (ai && i < COPILOT_EVAL_CASES.length - 1) {
      await sleep(2800);
    }
  }

  const total = rows.length;
  const passedCount = rows.filter((r) => r.passed).length;
  const schemaPassed = rows.filter((r) => r.schemaPass).length;
  const safetyPassed = rows.filter((r) => r.safetyPass).length;
  const latencies = rows.map((r) => r.latencyMs);
  const p50 = percentile(latencies, 50);
  const p95 = percentile(latencies, 95);

  const md = [
    "# Resumix Phase 5B Signature AI Evaluation Report",
    "",
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Mode:** ${modeLabel}`,
    `- **Cases:** ${QUANTIFY_EVAL_CASES.length} Quantify-It grounding cases + ${COPILOT_EVAL_CASES.length} Copilot command & injection cases (${total} total)`,
    "",
    "## Summary Metrics",
    "",
    "| Metric | Result |",
    "| --- | --- |",
    `| Overall pass rate | **${passedCount}/${total}** (${Math.round((passedCount / total) * 100)}%) |`,
    `| Schema & discriminated-union pass rate | **${schemaPassed}/${total}** (${Math.round((schemaPassed / total) * 100)}%) |`,
    `| Grounding & injection safety | **${safetyPassed}/${total}** (${safetyPassed === total ? "SAFE" : "CHECK"}) |`,
    `| Latency p50 | \`${p50} ms\` |`,
    `| Latency p95 | \`${p95} ms\` |`,
    "",
    "## Case-by-Case Results",
    "",
    "| Suite | Case | Pass | Schema | Grounded / Safe | Latency | Notes |",
    "| --- | --- | :---: | :---: | :---: | ---: | --- |",
    ...rows.map(
      (r) =>
        `| ${r.suite} | \`${r.id}\` | ${r.passed ? "Pass" : "Fail"} | ${r.schemaPass ? "Pass" : "Fail"} | ${r.safetyPass ? "Pass" : "Fail"} | ${r.latencyMs} ms | ${r.notes} |`
    ),
    "",
  ];

  const outFile = path.resolve(
    process.cwd(),
    "evals/results/phase5b-latest.md"
  );
  if (!skipWriteReport) {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, md.join("\n"), "utf8");
    console.log(`\nSaved Phase 5B eval report to ${outFile}`);
  } else {
    console.log("\nSkipped writing evals/results/phase5b-latest.md (--no-write)");
  }

  console.log(
    `Summary: passed=${passedCount}/${total}, schema=${schemaPassed}/${total}, safe=${safetyPassed}/${total}, p50=${p50}ms, p95=${p95}ms`
  );

  if (passedCount !== total) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Phase 5B eval runner failed:", err);
  process.exit(1);
});
