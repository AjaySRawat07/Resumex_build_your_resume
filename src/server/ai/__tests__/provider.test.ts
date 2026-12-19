/** @jest-environment node */
import { Type } from "@google/genai";
import { generateReply, streamReply } from "../provider";
const mockGenerate = jest.fn();
const mockStream = jest.fn();
const mockGeminiBackup = jest.fn();
jest.mock("../client", () => ({
  AI_MODEL: "mock",
  getGeminiClient: (key?: string) => ({
    models: {
      generateContent: key ? mockGeminiBackup : mockGenerate,
      generateContentStream: mockStream,
    },
  }),
}));
const options = { contents: "review my bullet", temperature: 0.2 };
beforeEach(() => {
  jest.resetAllMocks();
  process.env.GEMINI_API_KEY = "fixture-primary";
  delete process.env.GEMINI_FALLBACK_API_KEY;
  process.env.OPENAI_API_KEY = "sk-test";
  process.env.OPENAI_FALLBACK_MODEL = "backup";
  jest
    .spyOn(global, "fetch")
    .mockResolvedValue(
      Response.json({ choices: [{ message: { content: "backup result" } }] })
    );
});
afterEach(() => jest.restoreAllMocks());

test("fails over on outage with the original task and system safeguards", async () => {
  mockGenerate.mockRejectedValueOnce(new Error("unavailable"));
  expect((await generateReply(options)).text).toBe("backup result");
  const payload = JSON.parse((fetch as jest.Mock).mock.calls[0][1].body);
  expect(payload.messages[0].content).toContain("Never invent");
  expect(payload.messages[1].content).toBe(options.contents);
});
test("no backup request without both settings or after cancellation", async () => {
  mockGenerate.mockRejectedValue(new Error("offline"));
  await expect(
    generateReply({ ...options, signal: AbortSignal.abort() })
  ).rejects.toThrow();
  delete process.env.OPENAI_API_KEY;
  await expect(generateReply(options)).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
test("blocked responses never go to the backup", async () => {
  mockGenerate.mockResolvedValueOnce({
    promptFeedback: { blockReason: "SAFETY" },
  });
  await generateReply(options);
  expect(fetch).not.toHaveBeenCalled();
});
test("can replace an unavailable stream before the first token", async () => {
  mockStream.mockRejectedValueOnce(new Error("offline"));
  expect((await streamReply(options).next()).value.text).toBe("backup result");
});
test("never replays a partially displayed answer", async () => {
  mockStream.mockResolvedValueOnce(
    (async function* () {
      yield { text: "first" };
      throw new Error("interrupted");
    })()
  );
  const stream = streamReply(options);
  await stream.next();
  await expect(stream.next()).rejects.toThrow("interrupted");
  expect(fetch).not.toHaveBeenCalled();
});

test("rejects malformed structured output before falling back", async () => {
  mockGenerate.mockResolvedValueOnce({ text: "{}" });
  await generateReply({
    ...options,
    schema: { type: Type.OBJECT },
    acceptsJson: () => false,
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("uses a second Gemini key with the same model, schema, and prompt", async () => {
  process.env.GEMINI_FALLBACK_API_KEY = "fixture-secondary";
  delete process.env.OPENAI_FALLBACK_MODEL;
  mockGenerate.mockRejectedValueOnce(new Error("unavailable"));
  mockGeminiBackup.mockResolvedValueOnce({ text: '{"score":60}' });
  const result = await generateReply({
    ...options,
    schema: { type: Type.OBJECT },
  });
  expect(result.text).toBe('{"score":60}');
  expect(mockGeminiBackup).toHaveBeenCalledWith({
    ...mockGenerate.mock.calls[0][0],
    config: {
      ...mockGenerate.mock.calls[0][0].config,
      abortSignal: expect.any(AbortSignal),
    },
  });
  expect(fetch).not.toHaveBeenCalled();
});

test("a misplaced Google key stays with Google even if an OpenAI model is set", async () => {
  process.env.OPENAI_API_KEY = "AIza" + "x".repeat(35);
  mockStream.mockRejectedValueOnce(new Error("unavailable"));
  mockGeminiBackup.mockResolvedValueOnce({ text: "second account" });
  expect((await streamReply(options).next()).value.text).toBe("second account");
  expect(fetch).not.toHaveBeenCalled();
});

test("does not retry with a duplicate Gemini key", async () => {
  process.env.GEMINI_FALLBACK_API_KEY = process.env.GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  mockGenerate.mockRejectedValueOnce(new Error("offline"));
  await expect(generateReply(options)).rejects.toThrow("offline");
  expect(mockGeminiBackup).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});
