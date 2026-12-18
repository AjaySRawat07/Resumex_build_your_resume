/** @jest-environment node */
import { POST } from "@/app/api/ai/parse-resume/route";
import { linkedin, resume } from "../../../../e2e/fixtures/jobs";

const mockGenerate = jest.fn();
const mockQuota = jest.fn();
jest.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "fixture" }),
}));
jest.mock("../client", () => ({
  AI_MODEL: "mock",
  getGeminiClient: () => ({ models: { generateContent: mockGenerate } }),
}));
jest.mock("../rateLimit", () => ({
  enforceAuthenticatedAiQuota: () => mockQuota(),
}));
jest.mock("../telemetry", () => ({ logAiUsage: jest.fn() }));
jest.mock("@/server/supabase/admin", () => ({ uploadResumeFile: jest.fn() }));

function request() {
  const body = new FormData();
  body.set("resumeText", resume);
  body.set("jobDescription", linkedin);
  return POST(
    new Request("http://localhost/api/ai/parse-resume", {
      method: "POST",
      body,
    })
  );
}

beforeEach(() => {
  mockGenerate.mockReset();
  mockQuota.mockResolvedValue({ allowed: true });
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

test.each(["timeout", "malformed", "schema", "empty"])(
  "keeps a score on %s and logs only metadata",
  async (mode) => {
    if (mode === "timeout")
      mockGenerate.mockRejectedValue(new Error(resume + linkedin));
    else
      mockGenerate.mockResolvedValue({
        text: mode === "empty" ? "" : mode === "schema" ? "{}" : "{",
      });
    const result = await request();
    expect(result.status).toBe(200);
    const report = await result.json();
    expect(report.code).toBe("AI_UNAVAILABLE");
    expect(report.atsReport.keywordMatch).toBeGreaterThan(0);
    expect(report.parsedResume).toBeUndefined();
    const log = JSON.parse((console.error as jest.Mock).mock.calls[0][0]);
    expect(log.requestId).toBe(report.requestId);
    expect(log.stage).toBe(
      mode === "timeout"
        ? "provider"
        : mode === "schema"
          ? "provider-schema"
          : "provider-json"
    );
    expect(JSON.stringify(log)).not.toMatch(
      /Sample Developer|Responsibilities/
    );
  }
);

test("valid provider output still imports and blends", async () => {
  mockGenerate.mockResolvedValue({
    text: JSON.stringify({
      parsedResume: {
        personalInfo: { fullName: "Sample Developer" },
        summary: resume,
      },
      atsReport: {
        overallScore: 80,
        keywordMatch: 90,
        atsFormatting: 70,
        quantifiedImpact: 85,
      },
    }),
  });
  const result = await (await request()).json();
  expect(result.parsedResume.personalInfo.fullName).toBe("Sample Developer");
  expect(result.atsReport.keywordMatch).toBeLessThan(90);
  expect(result.warning).toBeUndefined();
});

test("quota rejection stops provider calls", async () => {
  mockQuota.mockResolvedValue({ allowed: false, retryAfterSeconds: 90 });
  const result = await request();
  expect(result.status).toBe(429);
  expect(result.headers.get("retry-after")).toBe("90");
  expect((await result.json()).code).toBe("RATE_LIMITED");
  expect(mockGenerate).not.toHaveBeenCalled();
});
