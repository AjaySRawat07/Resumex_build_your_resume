/** @jest-environment node */
const mockGetDocument = jest.fn();
const mockWorkerHandler = { setup: jest.fn() };

jest.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  __esModule: true,
  getDocument: (...args: unknown[]) => mockGetDocument(...args),
}));

jest.mock("pdfjs-dist/legacy/build/pdf.worker.mjs", () => ({
  __esModule: true,
  WorkerMessageHandler: mockWorkerHandler,
}));

import {
  extractPdf,
  findPdfHeaderOffset,
  isAllowedPdfMime,
} from "@/server/ai/extract-pdf";

const LONG_RESUME_TEXT =
  "Ajay Kumar Senior Frontend Engineer React Next.js TypeScript Tailwind CSS Node.js PostgreSQL GraphQL Redux REST APIs Docker CI/CD GitHub Actions built scalable web applications improving performance by 45 percent across 200k monthly users.";

function makePage(items: Array<{ str: string; x?: number; y?: number; width?: number }>, annotations: unknown[] = []) {
  return {
    getViewport: () => ({ width: 612, height: 792 }),
    getTextContent: async () => ({
      items: items.map((item, idx) => ({
        str: item.str,
        width: item.width ?? item.str.length * 5,
        transform: [1, 0, 0, 1, item.x ?? 50, item.y ?? 750 - idx * 14],
      })),
    }),
    getAnnotations: async () => annotations,
    cleanup: jest.fn(),
  };
}

beforeEach(() => {
  mockGetDocument.mockReset();
});

describe("findPdfHeaderOffset", () => {
  test("finds %PDF- at offset 0 and after UTF-8 BOM or preamble within 1024 bytes", () => {
    expect(findPdfHeaderOffset(Buffer.from("%PDF-1.7\n"))).toBe(0);
    expect(
      findPdfHeaderOffset(
        Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from("%PDF-1.7\n")])
      )
    ).toBe(3);
    expect(
      findPdfHeaderOffset(Buffer.from(" ".repeat(500) + "%PDF-1.5\n"))
    ).toBe(500);
  });

  test("rejects missing %PDF- or header beyond the first 1024 bytes", () => {
    expect(findPdfHeaderOffset(Buffer.from("NOT_A_PDF"))).toBe(-1);
    expect(findPdfHeaderOffset(Buffer.from("%PDF"))).toBe(-1);
    expect(
      findPdfHeaderOffset(Buffer.from(" ".repeat(1025) + "%PDF-1.7\n"))
    ).toBe(-1);
  });
});

describe("isAllowedPdfMime", () => {
  test.each([
    "application/pdf",
    "APPLICATION/PDF",
    "application/pdf; charset=binary",
    "application/x-pdf",
    "application/acrobat",
    "application/vnd.pdf",
    "application/octet-stream",
    "binary/octet-stream",
    "application/force-download",
    "",
  ])("accepts valid or generic browser MIME type %j", (type) => {
    expect(isAllowedPdfMime({ type })).toBe(true);
  });

  test.each([
    "text/plain",
    "text/html",
    "image/png",
    "application/json",
    "application/zip",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ])("rejects explicit non-PDF MIME type %j", (type) => {
    expect(isAllowedPdfMime({ type })).toBe(false);
  });
});

describe("extractPdf", () => {
  test("configures pdfjs-dist with tolerant options, asset paths, and preloaded worker", async () => {
    const destroy = jest.fn().mockResolvedValue(undefined);
    mockGetDocument.mockReturnValueOnce({
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () => makePage([{ str: LONG_RESUME_TEXT }]),
      }),
      destroy,
    });

    const result = await extractPdf(Buffer.from("%PDF-1.7\nvalid"));
    expect("text" in result).toBe(true);
    expect(destroy).toHaveBeenCalledTimes(1);

    const pdfGlobal = globalThis as typeof globalThis & {
      pdfjsWorker?: { WorkerMessageHandler?: unknown };
    };
    expect(pdfGlobal.pdfjsWorker?.WorkerMessageHandler).toBe(mockWorkerHandler);

    const [opts] = mockGetDocument.mock.calls[0];
    expect(opts.stopAtErrors).toBe(false);
    expect(opts.disableFontFace).toBe(true);
    expect(opts.useWorkerFetch).toBe(false);
    expect(opts.standardFontDataUrl).toMatch(/standard_fonts\/$/);
    expect(opts.cMapUrl).toMatch(/cmaps\/$/);
    expect(opts.cMapPacked).toBe(true);
  });

  test("skips a single broken page when other pages yield selectable resume text", async () => {
    mockGetDocument.mockReturnValueOnce({
      promise: Promise.resolve({
        numPages: 2,
        getPage: async (pageNum: number) => {
          if (pageNum === 2) throw new Error("Corrupt page 2 stream");
          return makePage([{ str: LONG_RESUME_TEXT }]);
        },
      }),
      destroy: jest.fn().mockResolvedValue(undefined),
    });

    const result = await extractPdf(Buffer.from("%PDF-1.7\nmulti-page"));
    expect("text" in result).toBe(true);
    if ("text" in result) {
      expect(result.text).toContain("Senior Frontend Engineer");
    }
  });

  test("extracts fillable AcroForm widget field text in addition to page content", async () => {
    mockGetDocument.mockReturnValueOnce({
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () =>
          makePage(
            [{ str: "Resume" }],
            [{ subtype: "Widget", fieldValue: LONG_RESUME_TEXT }]
          ),
      }),
      destroy: jest.fn().mockResolvedValue(undefined),
    });

    const result = await extractPdf(Buffer.from("%PDF-1.7\nacroform"));
    expect("text" in result).toBe(true);
    if ("text" in result) {
      expect(result.text).toContain("Senior Frontend Engineer");
    }
  });

  test("retries unsliced buffer when a BOM/preamble PDF fails sliced parsing", async () => {
    const invalidErr = new Error("Invalid PDF structure.");
    invalidErr.name = "InvalidPDFException";

    mockGetDocument
      .mockReturnValueOnce({
        promise: Promise.reject(invalidErr),
        destroy: jest.fn().mockResolvedValue(undefined),
      })
      .mockReturnValueOnce({
        promise: Promise.resolve({
          numPages: 1,
          getPage: async () => makePage([{ str: LONG_RESUME_TEXT }]),
        }),
        destroy: jest.fn().mockResolvedValue(undefined),
      });

    const bomPdf = Buffer.concat([
      Buffer.from([0xef, 0xbb, 0xbf]),
      Buffer.from("%PDF-1.7\nbody"),
    ]);
    const result = await extractPdf(bomPdf);
    expect("text" in result).toBe(true);
    expect(mockGetDocument).toHaveBeenCalledTimes(2);
    expect(mockGetDocument.mock.calls[0][0].data.byteLength).toBe(
      bomPdf.byteLength - 3
    );
    expect(mockGetDocument.mock.calls[1][0].data.byteLength).toBe(
      bomPdf.byteLength
    );
  });

  test("classifies PasswordException, PDF structure errors, worker failures, oversized, and no-text accurately", async () => {
    const passErr = new Error("No password given");
    passErr.name = "PasswordException";
    mockGetDocument.mockReturnValueOnce({
      promise: Promise.reject(passErr),
      destroy: jest.fn().mockResolvedValue(undefined),
    });
    expect((await extractPdf(Buffer.from("%PDF-1.7\nlocked")))).toMatchObject({
      code: "PDF_ENCRYPTED",
      cause: passErr,
    });

    const structErr = new Error("Invalid PDF structure.");
    structErr.name = "InvalidPDFException";
    mockGetDocument.mockReturnValueOnce({
      promise: Promise.reject(structErr),
      destroy: jest.fn().mockResolvedValue(undefined),
    });
    expect((await extractPdf(Buffer.from("%PDF-1.7\nbroken")))).toMatchObject({
      code: "PDF_UNREADABLE",
      cause: structErr,
    });

    const workerErr = new Error(
      'Setting up fake worker failed: "Cannot find module \'./pdf.worker.mjs\'".'
    );
    mockGetDocument.mockReturnValueOnce({
      promise: Promise.reject(workerErr),
      destroy: jest.fn().mockResolvedValue(undefined),
    });
    expect((await extractPdf(Buffer.from("%PDF-1.7\nvalid")))).toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      cause: workerErr,
    });

    mockGetDocument.mockReturnValueOnce({
      promise: Promise.resolve({
        numPages: 51,
        getPage: jest.fn(),
      }),
      destroy: jest.fn().mockResolvedValue(undefined),
    });
    expect(await extractPdf(Buffer.from("%PDF-1.7\nlong"))).toEqual({
      code: "PDF_TOO_LARGE",
    });

    mockGetDocument.mockReturnValueOnce({
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () => makePage([{ str: "Too short" }]),
      }),
      destroy: jest.fn().mockResolvedValue(undefined),
    });
    expect(await extractPdf(Buffer.from("%PDF-1.7\nscanned"))).toEqual({
      code: "PDF_NO_TEXT",
    });
  });
});
