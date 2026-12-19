import type { ScoreDetails } from "./scorecard";

export async function readScanResponse(
  response: Response,
  onProgress: (details: ScoreDetails) => void
) {
  if (
    !response.body ||
    !response.headers.get("content-type")?.includes("application/x-ndjson")
  )
    return response.json();
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += value ?? "";
      const lines = buffer.split("\n");
      buffer = done ? "" : lines.pop()!;
      for (const line of lines) {
        if (!line.trim()) continue;
        const payload = JSON.parse(line);
        if (payload.preliminary) onProgress(payload.preliminary);
        else return payload;
      }
      if (done) throw new Error("Incomplete scan response");
    }
  } finally {
    reader.releaseLock();
  }
}
