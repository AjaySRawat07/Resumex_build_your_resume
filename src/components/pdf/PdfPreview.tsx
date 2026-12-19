"use client";
import { useEffect, useRef, useState } from "react";
import type {
  PDFDocumentProxy,
  PDFDocumentLoadingTask,
  RenderTask,
} from "pdfjs-dist";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateResumeBlob, type PdfOptions } from "./generateResumePdf";

export default function PdfPreview({
  data,
  templateId,
  accentColor,
  designConfig,
  onPageCount,
}: PdfOptions & { onPageCount: (count: number) => void }) {
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [failed, setFailed] = useState(false);
  const [rendered, setRendered] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let disposed = false;
    let task: PDFDocumentLoadingTask | undefined;
    async function load() {
      const [blob, pdfjs] = await Promise.all([
        generateResumeBlob({ data, templateId, accentColor, designConfig }),
        import("pdfjs-dist"),
      ]);
      const bytes = await blob.arrayBuffer();
      if (disposed) return;
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      task = pdfjs.getDocument({ data: new Uint8Array(bytes) });
      const document = await task.promise;
      if (!disposed) {
        setDoc(document);
        onPageCount(document.numPages);
      }
    }
    const timer = setTimeout(
      () =>
        void load().catch(() => {
          if (!disposed) setFailed(true);
        }),
      350
    );
    return () => {
      disposed = true;
      clearTimeout(timer);
      void task?.destroy().catch(() => {});
    };
  }, [data, templateId, accentColor, designConfig, onPageCount]);

  useEffect(() => {
    if (!doc) return;
    let disposed = false;
    let render: RenderTask | undefined;
    doc
      .getPage(page)
      .then(async (sheet) => {
        const target = canvas.current;
        if (!target || disposed) return;
        const viewport = sheet.getViewport({ scale: 2.25 });
        target.width = Math.ceil(viewport.width);
        target.height = Math.ceil(viewport.height);
        render = sheet.render({ canvas: target, viewport });
        await render.promise;
        if (!disposed) setRendered(page);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      render?.cancel();
    };
  }, [doc, page]);

  if (failed)
    return (
      <p role="alert">
        PDF preview failed. Switch to the visual preview or try downloading the
        PDF.
      </p>
    );
  return (
    <section aria-label="PDF pages" className="mx-auto max-w-[560px]">
      {doc && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-1 rounded-lg border border-hairline bg-surface p-1 text-xs">
          <Button
            variant="ghost"
            aria-label="Previous PDF page"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span aria-live="polite">
            Page {page} of {doc.numPages}
          </span>
          <Button
            variant="ghost"
            aria-label="Next PDF page"
            disabled={page === doc.numPages}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
          <Button
            variant="ghost"
            aria-label="Zoom out"
            disabled={zoom <= 100}
            onClick={() => setZoom(zoom - 25)}
          >
            <Minus />
          </Button>
          <button
            type="button"
            aria-label="Fit PDF to width"
            className="min-h-10 cursor-pointer font-mono"
            onClick={() => setZoom(100)}
          >
            {zoom}%
          </button>
          <Button
            variant="ghost"
            aria-label="Zoom in"
            disabled={zoom >= 250}
            onClick={() => setZoom(zoom + 25)}
          >
            <Plus />
          </Button>
        </div>
      )}
      {rendered !== page && (
        <p role="status" className="p-4 text-center text-sm">
          Preparing the exported PDF…
        </p>
      )}
      <div
        className="max-h-[75dvh] overflow-auto rounded-sm shadow-e3"
        tabIndex={0}
      >
        <canvas
          ref={canvas}
          aria-label={`PDF page ${page}`}
          className="max-w-none bg-white"
          hidden={rendered !== page}
          style={{ width: zoom + "%" }}
        />
      </div>
    </section>
  );
}
