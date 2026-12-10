/**
 * @jest-environment node
 */

import { streamAiText } from "@/lib/ai-stream-client";

describe("streamAiText", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("accumulates streamed text chunks progressively", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode("Engineered "));
        controller.enqueue(encoder.encode("edge APIs "));
        controller.enqueue(encoder.encode("cutting latency by [add metric]."));
        controller.close();
      },
    });

    global.fetch = jest.fn().mockResolvedValue(
      new Response(stream, { status: 200 })
    ) as unknown as typeof fetch;

    const chunks: string[] = [];
    const res = await streamAiText(
      {
        feature: "bullet",
        bullet: "Worked on APIs",
        role: "Backend Engineer",
        tone: "impact",
      },
      { onChunk: (acc) => chunks.push(acc) }
    );

    expect(res).toEqual({
      ok: true,
      text: "Engineered edge APIs cutting latency by [add metric].",
      aborted: false,
    });
    expect(chunks.length).toBeGreaterThanOrEqual(3);
  });

  it("stops cleanly mid-stream when AbortController aborts", async () => {
    const controller = new AbortController();
    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";

    global.fetch = jest.fn().mockRejectedValue(abortErr) as unknown as typeof fetch;

    controller.abort();
    const res = await streamAiText(
      {
        feature: "bullet",
        bullet: "Worked on APIs",
        role: "Backend Engineer",
        tone: "concise",
      },
      { signal: controller.signal, onChunk: jest.fn() }
    );

    expect(res).toEqual({ ok: true, text: "", aborted: true });
  });

  it("rejects HTML sign-in redirects instead of streaming markup into the resume", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      new Response("<html><body>Sign in</body></html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      })
    ) as unknown as typeof fetch;

    const onChunk = jest.fn();
    const res = await streamAiText(
      {
        feature: "summary",
        resumeData: {} as never,
        targetRole: "Engineer",
      },
      { onChunk }
    );

    expect(res.ok).toBe(false);
    expect(onChunk).not.toHaveBeenCalled();
  });
});
