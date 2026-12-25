/** @jest-environment node */
import { GET, POST } from "@/app/api/ai/parse-resume/route";
import { resetLocalGuestReviewLimits } from "@/server/security/guest-scan-limit";
import { linkedin, resume } from "../../../../e2e/fixtures/jobs";

const mockGenerate = jest.fn();
const mockQuota = jest.fn();
const mockAuth = jest.fn();
const mockExtractPdf = jest.fn();
jest.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));
jest.mock("../extract-pdf", () => {
  const actual = jest.requireActual("../extract-pdf");
  return {
    ...actual,
    extractPdf: (...args: unknown[]) => mockExtractPdf(...args),
  };
});
jest.mock("../client", () => ({
  AI_MODEL: "mock",
  getGeminiClient: () => ({ models: { generateContent: mockGenerate } }),
}));
jest.mock("../rateLimit", () => ({
  enforceAuthenticatedAiQuota: () => mockQuota(),
}));
jest.mock("../telemetry", () => ({ logAiUsage: jest.fn() }));
jest.mock("@/server/supabase/admin", () => ({ uploadResumeFile: jest.fn() }));

function request(stream = false, extraHeaders: Record<string, string> = {}) {
  const body = new FormData();
  body.set("resumeText", resume);
  body.set("jobDescription", linkedin);
  return POST(
    new Request("http://localhost/api/ai/parse-resume", {
      method: "POST",
      headers: {
        ...(stream ? { Accept: "application/x-ndjson" } : {}),
        ...extraHeaders,
      },
      body,
    })
  );
}

beforeEach(() => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.GEMINI_FALLBACK_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_FALLBACK_MODEL;
  resetLocalGuestReviewLimits();
  mockAuth.mockReset();
  mockAuth.mockResolvedValue({ userId: "fixture" });
  mockGenerate.mockReset();
  mockExtractPdf.mockReset();
  mockExtractPdf.mockResolvedValue({ text: resume });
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
  const { deterministicScore, semanticScore, overallScore } = result.atsReport;
  expect(semanticScore).toBe(80);
  expect(overallScore).toBe(
    Math.round((60 * deterministicScore + 40 * semanticScore) / 100)
  );
});

test("quota rejection stops provider calls", async () => {
  mockQuota.mockResolvedValue({ allowed: false, retryAfterSeconds: 90 });
  const result = await request();
  expect(result.status).toBe(429);
  expect(result.headers.get("retry-after")).toBe("90");
  expect((await result.json()).code).toBe("RATE_LIMITED");
  expect(mockGenerate).not.toHaveBeenCalled();
});

test("sends initial rule scores while the provider is still pending", async () => {
  let finish!: () => void;
  mockGenerate.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = () => resolve({ text: "" });
    })
  );
  const response = await request(true);
  const reader = response
    .body!.pipeThrough(new TextDecoderStream())
    .getReader();
  const first = JSON.parse((await reader.read()).value!);
  expect(first.preliminary.breakdown).toHaveProperty("keywordMatch");
  finish();
  const final = JSON.parse((await reader.read()).value!);
  expect(final.atsReport.overallScore).toBe(
    first.preliminary.deterministicScore
  );
  expect(final.atsReport.semanticScore).toBeUndefined();
  expect(final.recommendedRoles).toHaveLength(4);
});

test("anonymous guests get 2 free reviews and must log in on the 3rd attempt", async () => {
  mockAuth.mockResolvedValue({ userId: null });
  mockGenerate.mockResolvedValue({ text: "" });
  const headers = { "x-forwarded-for": "198.51.100.42", "user-agent": "GuestBrowser" };

  const statusRes = await GET(
    new Request("http://localhost/api/ai/parse-resume", { method: "GET", headers })
  );
  expect(statusRes.status).toBe(200);
  const statusJson = await statusRes.json();
  expect(statusJson.authenticated).toBe(false);
  expect(statusJson.guestAllowance).toEqual({ limit: 2, used: 0, remaining: 2 });

  const r1 = await request(false, headers);
  expect(r1.status).toBe(200);
  const j1 = await r1.json();
  expect(j1.guestAllowance).toEqual({ limit: 2, used: 1, remaining: 1 });
  expect(j1.recommendedRoles).toHaveLength(4);

  const r2 = await request(false, headers);
  expect(r2.status).toBe(200);
  const j2 = await r2.json();
  expect(j2.guestAllowance).toEqual({ limit: 2, used: 2, remaining: 0 });

  const r3 = await request(false, headers);
  expect(r3.status).toBe(401);
  const j3 = await r3.json();
  expect(j3.code).toBe("FREE_LIMIT_REACHED");
  expect(j3.error).toMatch(/2 free resume reviews/i);
  expect(j3.guestAllowance).toEqual({ limit: 2, used: 2, remaining: 0 });
});

test.each([
  ["empty MIME", ""],
  ["octet-stream", "application/octet-stream"],
  ["x-pdf", "application/x-pdf"],
  ["parameterized pdf", "application/pdf; charset=binary"],
])("accepts valid PDF uploads with %s and BOM/preamble header offset", async (_label, mimeType) => {
  mockGenerate.mockResolvedValue({ text: "" });
  const bomPdf = Buffer.concat([
    Buffer.from([0xef, 0xbb, 0xbf]),
    Buffer.from("%PDF-1.7\nvalid-body"),
  ]);
  const body = new FormData();
  body.set(
    "file",
    new File([bomPdf], "Ajay_Frontend_Dev_Resume.pdf", { type: mimeType })
  );
  body.set("jobDescription", linkedin);

  const response = await POST(
    new Request("http://localhost/api/ai/parse-resume", {
      method: "POST",
      body,
    })
  );
  expect(response.status).toBe(200);
  expect(mockExtractPdf).toHaveBeenCalledWith(expect.any(Buffer), 3);
});

test("rejects non-PDF MIME or missing %PDF- header with 400 PDF_CORRUPT and separates 422 PDF_UNREADABLE", async () => {
  const plainBody = new FormData();
  plainBody.set(
    "file",
    new File([Buffer.from("%PDF-1.7\nspoof")], "notes.txt", {
      type: "text/plain",
    })
  );
  const plainRes = await POST(
    new Request("http://localhost/api/ai/parse-resume", {
      method: "POST",
      body: plainBody,
    })
  );
  expect(plainRes.status).toBe(400);
  expect((await plainRes.json()).code).toBe("PDF_CORRUPT");
  expect(mockExtractPdf).not.toHaveBeenCalled();

  const invalidErr = new Error("Invalid PDF structure.");
  invalidErr.name = "InvalidPDFException";
  mockExtractPdf.mockResolvedValueOnce({
    code: "PDF_UNREADABLE",
    cause: invalidErr,
  });
  const brokenBody = new FormData();
  brokenBody.set(
    "file",
    new File([Buffer.from("%PDF-1.7\ntruncated")], "broken.pdf", {
      type: "application/pdf",
    })
  );
  const brokenRes = await POST(
    new Request("http://localhost/api/ai/parse-resume", {
      method: "POST",
      body: brokenBody,
    })
  );
  expect(brokenRes.status).toBe(422);
  const brokenJson = await brokenRes.json();
  expect(brokenJson.code).toBe("PDF_UNREADABLE");
  const lastLog = JSON.parse(
    (console.error as jest.Mock).mock.calls.at(-1)[0]
  );
  expect(lastLog.stage).toBe("pdf-extraction");
  expect(lastLog.code).toBe("PDF_UNREADABLE");
  expect(lastLog.kind).toBe("InvalidPDFException");
});
