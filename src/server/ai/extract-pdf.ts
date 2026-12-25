import "server-only";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { normalizeScanText } from "./scan-text";

const PDF_MAGIC = Buffer.from("%PDF-", "ascii");
const PDF_HEADER_SCAN_LIMIT = 1024;
const MAX_PDF_PAGES = 50;
const MIN_EXTRACTED_CHARS = 200;

const ALLOWED_GENERIC_PDF_MIMES = new Set([
  "",
  "application/pdf",
  "application/acrobat",
  "application/octet-stream",
  "binary/octet-stream",
  "application/download",
  "application/force-download",
  "application/x-download",
]);

/**
 * ISO 32000-1 §7.5.2 allows the %PDF- header anywhere in the first 1,024 bytes
 * (for example after a UTF-8 BOM, whitespace, or printer/download preamble).
 */
export function findPdfHeaderOffset(buffer: Buffer): number {
  if (buffer.byteLength < PDF_MAGIC.byteLength) return -1;
  const searchWindow = buffer.subarray(
    0,
    Math.min(buffer.byteLength, PDF_HEADER_SCAN_LIMIT)
  );
  return searchWindow.indexOf(PDF_MAGIC);
}

/**
 * Accepts standard PDF MIME types as well as empty or generic binary MIME types
 * that Linux/Windows browsers and drag-and-drop portals often attach to .pdf files,
 * while rejecting explicit non-PDF MIME types such as text/plain or image/png.
 */
export function isAllowedPdfMime(file: Pick<File, "type">): boolean {
  const mime = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  return ALLOWED_GENERIC_PDF_MIMES.has(mime) || mime.includes("pdf");
}

type PdfJsModule = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
type PdfJsWorkerModule = typeof import("pdfjs-dist/legacy/build/pdf.worker.mjs");

let pdfJsLoader: Promise<PdfJsModule> | null = null;

async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsLoader) {
    pdfJsLoader = (async () => {
      const [pdfjs, worker] = await Promise.all([
        import("pdfjs-dist/legacy/build/pdf.mjs"),
        import("pdfjs-dist/legacy/build/pdf.worker.mjs"),
      ]);
      const pdfGlobal = globalThis as typeof globalThis & {
        pdfjsWorker?: PdfJsWorkerModule;
      };
      if (!pdfGlobal.pdfjsWorker) {
        pdfGlobal.pdfjsWorker = worker;
      }
      return pdfjs;
    })().catch((error) => {
      pdfJsLoader = null;
      throw error;
    });
  }
  return pdfJsLoader;
}

function resolvePdfJsAssetDir(
  subdir: "standard_fonts" | "cmaps"
): string | undefined {
  const candidates: string[] = [];
  try {
    const req = createRequire(path.join(process.cwd(), "package.json"));
    const pkgPath = req.resolve("pdfjs-dist/package.json");
    candidates.push(path.join(path.dirname(pkgPath), subdir));
  } catch {
    // Fall back to direct node_modules path below.
  }
  candidates.push(
    path.join(process.cwd(), "node_modules", "pdfjs-dist", subdir)
  );
  for (const dir of candidates) {
    if (existsSync(dir)) {
      // pdfjs-dist getFactoryUrlProp requires a trailing forward slash on all OSes.
      return dir.replace(/\\/g, "/").replace(/\/?$/, "/");
    }
  }
  return undefined;
}

function getErrorName(error: unknown): string {
  if (error instanceof Error) return error.name;
  if (error && typeof error === "object" && "name" in error && typeof error.name === "string") {
    return error.name;
  }
  return "";
}

function isRuntimeExtractionError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const errCode =
    "code" in error && typeof error.code === "string" ? error.code : "";
  if (
    errCode === "ERR_MODULE_NOT_FOUND" ||
    errCode === "MODULE_NOT_FOUND" ||
    errCode === "ENOENT" ||
    errCode === "EACCES"
  ) {
    return true;
  }
  return /Setting up fake worker failed|Cannot find module|Cannot find package/i.test(
    error.message
  );
}

export type PdfExtractResult =
  | { text: string }
  | {
      code:
        | "PDF_TOO_LARGE"
        | "PDF_NO_TEXT"
        | "PDF_ENCRYPTED"
        | "PDF_UNREADABLE"
        | "SERVICE_UNAVAILABLE";
      cause?: unknown;
    };

async function extractFromBuffer(
  pdfjs: PdfJsModule,
  data: Buffer,
  standardFontDataUrl?: string,
  cMapUrl?: string
): Promise<PdfExtractResult> {
  const task = pdfjs.getDocument({
    data: new Uint8Array(data),
    verbosity: 0,
    stopAtErrors: false,
    disableFontFace: true,
    useSystemFonts: false,
    useWorkerFetch: false,
    ...(standardFontDataUrl ? { standardFontDataUrl } : {}),
    ...(cMapUrl ? { cMapUrl, cMapPacked: true } : {}),
  });

  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_PDF_PAGES) return { code: "PDF_TOO_LARGE" };
    if (doc.numPages === 0) return { code: "PDF_NO_TEXT" };

    const pages: string[] = [];
    let succeededPages = 0;
    let lastPageError: unknown;

    for (let i = 1; i <= doc.numPages; i++) {
      let page: Awaited<ReturnType<typeof doc.getPage>> | undefined;
      try {
        page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 1 });
        const mid =
          Number.isFinite(viewport.width) && viewport.width > 0
            ? viewport.width / 2
            : 306;
        const { items } = await page.getTextContent();
        const words = items.flatMap((item) => {
          if (!("str" in item) || !item.str.trim()) return [];
          const x =
            Array.isArray(item.transform) && Number.isFinite(item.transform[4])
              ? item.transform[4]
              : 0;
          const y =
            Array.isArray(item.transform) && Number.isFinite(item.transform[5])
              ? item.transform[5]
              : 0;
          const width =
            typeof item.width === "number" && Number.isFinite(item.width)
              ? item.width
              : 0;
          return [{ x, y, width, str: item.str }];
        });

        // Only split if a clear gutter separates two populated columns.
        const columns =
          words.every((w) => w.x + w.width < mid - 4 || w.x >= mid) &&
          words.filter((w) => w.x >= mid).length >= 3 &&
          words.filter((w) => w.x < mid).length >= 3;
        const side = (x: number) => Number(columns && x >= mid);
        words.sort((a, b) => side(a.x) - side(b.x) || b.y - a.y || a.x - b.x);
        let pageText = words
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
          .join("");

        try {
          const annotations = await page.getAnnotations();
          const formValues: string[] = [];
          for (const ann of annotations) {
            if (
              !ann ||
              typeof ann !== "object" ||
              !("subtype" in ann) ||
              ann.subtype !== "Widget" ||
              !("fieldValue" in ann)
            ) {
              continue;
            }
            const rawValue = ann.fieldValue;
            const values = Array.isArray(rawValue) ? rawValue : [rawValue];
            for (const entry of values) {
              if (typeof entry !== "string") continue;
              const trimmed = entry.trim();
              if (trimmed && !pageText.includes(trimmed)) {
                formValues.push(trimmed);
              }
            }
          }
          if (formValues.length > 0) {
            pageText = pageText
              ? `${pageText}\n${formValues.join("\n")}`
              : formValues.join("\n");
          }
        } catch {
          // Annotation text is best-effort for fillable resume templates.
        }

        pages.push(pageText);
        succeededPages++;
      } catch (pageError) {
        if (getErrorName(pageError) === "PasswordException") {
          throw pageError;
        }
        lastPageError = pageError;
      } finally {
        page?.cleanup();
      }
    }

    if (succeededPages === 0 && lastPageError) {
      throw lastPageError;
    }

    const text = normalizeScanText(pages.join("\n"));
    return text.length < MIN_EXTRACTED_CHARS
      ? { code: "PDF_NO_TEXT" }
      : { text };
  } catch (error) {
    if (getErrorName(error) === "PasswordException") {
      return { code: "PDF_ENCRYPTED", cause: error };
    }
    if (isRuntimeExtractionError(error)) {
      return { code: "SERVICE_UNAVAILABLE", cause: error };
    }
    return { code: "PDF_UNREADABLE", cause: error };
  } finally {
    await task.destroy().catch(() => {});
  }
}

export async function extractPdf(
  buffer: Buffer,
  headerOffset = findPdfHeaderOffset(buffer)
): Promise<PdfExtractResult> {
  let pdfjs: PdfJsModule;
  try {
    pdfjs = await loadPdfJs();
  } catch (error) {
    return { code: "SERVICE_UNAVAILABLE", cause: error };
  }

  const standardFontDataUrl = resolvePdfJsAssetDir("standard_fonts");
  const cMapUrl = resolvePdfJsAssetDir("cmaps");

  const primaryBuffer =
    headerOffset > 0 ? buffer.subarray(headerOffset) : buffer;
  const primary = await extractFromBuffer(
    pdfjs,
    primaryBuffer,
    standardFontDataUrl,
    cMapUrl
  );

  // If a leading preamble existed and xref offsets were relative to byte 0, retry unsliced.
  if (headerOffset > 0 && "code" in primary && primary.code === "PDF_UNREADABLE") {
    return extractFromBuffer(pdfjs, buffer, standardFontDataUrl, cMapUrl);
  }

  return primary;
}
