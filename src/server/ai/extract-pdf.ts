import "server-only";
import { normalizeScanText } from "./scan-text";

export async function extractPdf(buffer: Buffer) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: new Uint8Array(buffer),
    verbosity: 0,
    stopAtErrors: true,
    useSystemFonts: false,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 50) return { code: "PDF_TOO_LARGE" } as const;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const mid = page.getViewport({ scale: 1 }).width / 2;
      const { items } = await page.getTextContent();
      const words = items.flatMap((item) =>
        "str" in item && item.str.trim()
          ? [
              {
                x: item.transform[4],
                y: item.transform[5],
                width: item.width,
                str: item.str,
              },
            ]
          : []
      );
      // Only split if a clear gutter separates two populated columns.
      const columns =
        words.every((w) => w.x + w.width < mid - 4 || w.x >= mid) &&
        words.filter((w) => w.x >= mid).length >= 3 &&
        words.filter((w) => w.x < mid).length >= 3;
      const side = (x: number) => Number(columns && x >= mid);
      words.sort((a, b) => side(a.x) - side(b.x) || b.y - a.y || a.x - b.x);
      pages.push(
        words
          .map((w, j) => {
            const prev = words[j - 1];
            if (
              !prev ||
              side(w.x) !== side(prev.x) ||
              Math.abs(prev.y - w.y) > 2
            )
              return "\n" + w.str;
            return (w.x - prev.x - prev.width > 1 ? " " : "") + w.str;
          })
          .join("")
      );
      page.cleanup();
    }
    const text = normalizeScanText(pages.join("\n"));
    return text.length < 200 ? ({ code: "PDF_NO_TEXT" } as const) : { text };
  } catch (error) {
    return {
      code:
        error instanceof Error && error.name === "PasswordException"
          ? "PDF_ENCRYPTED"
          : "PDF_CORRUPT",
    } as const;
  } finally {
    await task.destroy();
  }
}
