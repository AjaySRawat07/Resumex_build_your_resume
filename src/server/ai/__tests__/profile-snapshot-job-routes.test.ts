/** @jest-environment node */
import { POST as postSnapshot } from "@/app/api/ai/profile-snapshot/route";
import { POST as postJob } from "@/app/api/ai/profile-job/route";
import {
  resetSnapshotBatchesForTest,
  validateSnapshotImage,
} from "@/server/ai/profile-image";
import {
  PROFILE_REVIEW_SYSTEM_INSTRUCTION,
  resolveSystemInstruction,
} from "@/server/ai/provider";
import { RESUMIX_SYSTEM_INSTRUCTION } from "@/server/ai/prompts";

const mockAuth = jest.fn();
const mockQuota = jest.fn();
const mockGenerate = jest.fn();
const mockLogUsage = jest.fn();

jest.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));
jest.mock("@/server/ai/rateLimit", () => ({
  enforceAuthenticatedAiQuota: (...args: unknown[]) => mockQuota(...args),
}));
jest.mock("@/server/ai/client", () => ({
  AI_MODEL: "mock",
  getGeminiClient: () => ({ models: { generateContent: mockGenerate } }),
}));
jest.mock("@/server/ai/telemetry", () => ({
  logAiUsage: (...args: unknown[]) => mockLogUsage(...args),
}));

/** Builds a minimal valid PNG header buffer with exact width/height. */
function makePngBuffer(width = 800, height = 600): Buffer {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

function makeSnapshotRequest(params: {
  buffer?: Buffer;
  filename?: string;
  platform?: string;
  sourceId?: string;
  batchId?: string;
}) {
  const form = new FormData();
  form.set(
    "image",
    new File(
      [new Uint8Array(params.buffer ?? makePngBuffer())],
      params.filename ?? "shot.png",
      {
        type: "image/png",
      }
    )
  );
  form.set("platform", params.platform ?? "linkedin");
  form.set("sourceId", params.sourceId ?? "snap-1");
  if (params.batchId) form.set("batchId", params.batchId);
  return postSnapshot(
    new Request("http://localhost/api/ai/profile-snapshot", {
      method: "POST",
      body: form,
    })
  );
}

beforeEach(() => {
  delete process.env.GEMINI_FALLBACK_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_FALLBACK_MODEL;
  resetSnapshotBatchesForTest();
  mockAuth.mockReset().mockResolvedValue({ userId: "user_snap" });
  mockQuota.mockReset().mockResolvedValue({ allowed: true });
  mockGenerate.mockReset();
  mockLogUsage.mockReset().mockResolvedValue(undefined);
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("server-owned system instructions", () => {
  test("isolates profile review instruction from general resume instruction", () => {
    expect(resolveSystemInstruction("resume_default")).toBe(
      RESUMIX_SYSTEM_INSTRUCTION
    );
    expect(resolveSystemInstruction("profile_transcribe")).toBe(
      PROFILE_REVIEW_SYSTEM_INSTRUCTION
    );
    expect(resolveSystemInstruction("profile_job_requirements")).toBe(
      PROFILE_REVIEW_SYSTEM_INSTRUCTION
    );
    expect(resolveSystemInstruction("profile_coach")).toBe(
      PROFILE_REVIEW_SYSTEM_INSTRUCTION
    );
    // Profile instruction must never encourage [add metric] placeholders
    expect(PROFILE_REVIEW_SYSTEM_INSTRUCTION).not.toContain("[add metric]");
  });
});

describe("validateSnapshotImage", () => {
  test("accepts valid PNG and rejects spoofed, oversized, and excessive-dimension images", () => {
    expect(validateSnapshotImage(makePngBuffer(1200, 900)).ok).toBe(true);
    expect(validateSnapshotImage(Buffer.from("not an image"))).toMatchObject({
      ok: false,
      code: "IMAGE_UNSUPPORTED",
    });
    expect(validateSnapshotImage(Buffer.alloc(3 * 1024 * 1024 + 1))).toMatchObject({
      ok: false,
      code: "IMAGE_TOO_LARGE",
    });
    expect(validateSnapshotImage(makePngBuffer(5000, 5000))).toMatchObject({
      ok: false,
      code: "IMAGE_DIMENSIONS_EXCEEDED",
    });
  });
});

describe("POST /api/ai/profile-snapshot (Task A)", () => {
  test("blocks signed-out access with 401", async () => {
    mockAuth.mockResolvedValueOnce({ userId: null });
    const res = await makeSnapshotRequest({});
    expect(res.status).toBe(401);
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  test("extracts profile excerpts, strips disallowed LinkedIn sections, and never returns a score", async () => {
    mockGenerate.mockResolvedValueOnce({
      text: JSON.stringify({
        imageKind: "profile",
        visibleHandle: "sample-dev",
        excerpts: [
          { section: "headline", text: "Software developer", quality: "clear" },
          {
            section: "about",
            text: "Frontend Developer focused on building",
            quality: "partial",
          },
          // Should be dropped on LinkedIn
          { section: "desiredRole", text: "Frontend", quality: "clear" },
        ],
      }),
      usageMetadata: { totalTokenCount: 220 },
    });

    const res = await makeSnapshotRequest({
      platform: "linkedin",
      sourceId: "snap-header",
      batchId: "batch-1",
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.sourceId).toBe("snap-header");
    expect(body.imageKind).toBe("profile");
    expect(body.visibleHandle).toBe("sample-dev");
    expect(body.excerpts).toHaveLength(2);
    expect(body.score).toBeUndefined();
    expect(body.totalScore).toBeUndefined();
  });

  test("drops excerpts and handle for unrelated ID documents", async () => {
    mockGenerate.mockResolvedValueOnce({
      text: JSON.stringify({
        imageKind: "unrelated",
        visibleHandle: "passport-1234",
        excerpts: [
          { section: "about", text: "Passport number 12345", quality: "clear" },
        ],
      }),
    });
    const res = await makeSnapshotRequest({ sourceId: "snap-id" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.imageKind).toBe("unrelated");
    expect(body.visibleHandle).toBeNull();
    expect(body.excerpts).toEqual([]);
  });

  test("charges quota once per bounded 5-image batch and blocks a 6th image", async () => {
    for (let i = 1; i <= 5; i++) {
      mockGenerate.mockResolvedValueOnce({
        text: JSON.stringify({
          imageKind: "profile",
          visibleHandle: null,
          excerpts: [{ section: "headline", text: "Engineer", quality: "clear" }],
        }),
      });
      const r = await makeSnapshotRequest({
        sourceId: `shot-${i}`,
        batchId: "batch-cap",
      });
      expect(r.status).toBe(200);
    }
    // Only 1 quota check for the whole 5-image batch
    expect(mockQuota).toHaveBeenCalledTimes(1);

    const sixth = await makeSnapshotRequest({
      sourceId: "shot-6",
      batchId: "batch-cap",
    });
    expect(sixth.status).toBe(429);
    expect((await sixth.json()).code).toBe("BATCH_LIMIT_REACHED");
  });

  test("never logs filenames or private content on provider timeout", async () => {
    const secretFile = "PRIVATE_PASSPORT_NAME_999.png";
    const err = new Error(`Timeout reading ${secretFile}`);
    err.name = "TimeoutError";
    mockGenerate.mockRejectedValue(err);

    const res = await makeSnapshotRequest({ filename: secretFile });
    expect(res.status).toBe(503);
    expect(JSON.stringify((console.error as jest.Mock).mock.calls)).not.toContain(
      secretFile
    );
  });
});

describe("POST /api/ai/profile-job (Task B)", () => {
  const posting =
    "Required skills include React or Vue, TypeScript and accessibility testing. GraphQL is a plus.";

  test("extracts verified requirements and returns local fallback on provider timeout", async () => {
    mockGenerate.mockResolvedValueOnce({
      text: JSON.stringify({
        requirements: [
          {
            label: "React or Vue",
            priority: "required",
            quote: "React or Vue",
            alternatives: ["React", "Vue"],
          },
          {
            label: "TypeScript",
            priority: "required",
            quote: "TypeScript",
            alternatives: ["TypeScript"],
          },
          {
            label: "Accessibility testing",
            priority: "required",
            quote: "accessibility testing",
            alternatives: ["accessibility testing"],
          },
          {
            label: "GraphQL",
            priority: "preferred",
            quote: "GraphQL is a plus",
            alternatives: ["GraphQL"],
          },
        ],
      }),
    });

    const okRes = await postJob(
      new Request("http://localhost/api/ai/profile-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: "Frontend Developer",
          jobDescription: posting,
        }),
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.requirements).toHaveLength(4);
    expect(okJson.score).toBeUndefined();

    // Timeout returns 503 with deterministic fallbackRequirements
    const timeoutErr = new Error("Timed out");
    timeoutErr.name = "TimeoutError";
    mockGenerate.mockRejectedValue(timeoutErr);
    const failRes = await postJob(
      new Request("http://localhost/api/ai/profile-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: "Frontend Developer",
          jobDescription: posting,
        }),
      })
    );
    expect(failRes.status).toBe(503);
    const failJson = await failRes.json();
    expect(failJson.code).toBe("AI_UNAVAILABLE");
    expect(failJson.fallbackRequirements.length).toBeGreaterThan(0);
  });
});
