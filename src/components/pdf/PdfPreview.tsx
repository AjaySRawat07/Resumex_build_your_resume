"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist";
import { FileWarning, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DocumentViewport, type DocumentView } from "./DocumentViewport";
import { generateResumeBlob, type PdfOptions } from "./generateResumePdf";

type Props = PdfOptions & {
  view: DocumentView;
  onPageCount: (count: number) => void;
};

export default function PdfPreview(props: Props) {
  const [attempt, setAttempt] = useState(0);
  return <PdfReader key={attempt} {...props} retry={() => setAttempt(attempt + 1)} />;
}

function PdfReader({
  data,
  templateId,
  accentColor,
  designConfig,
  view,
  onPageCount,
  retry,
}: Props & { retry: () => void }) {
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [failed, setFailed] = useState(false);
  const [rendered, setRendered] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { page, setPage, zoom } = view;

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
      if (disposed) return;
      setPage((previous) => Math.min(previous, document.numPages));
      setDoc(document);
      onPageCount(document.numPages);
    }
    const timer = setTimeout(
      () =>
        void load().catch(() => {
          if (!disposed) setFailed(true);
        }),
      250
    );
    return () => {
      disposed = true;
      clearTimeout(timer);
      void task?.destroy().catch(() => {});
    };
  }, [data, templateId, accentColor, designConfig, onPageCount, setPage]);

  // Render at higher resolution for close reading, with a bounded canvas on phones.
  const scale = zoom === "page" ? 2.25 : Math.min(4, Math.max(2.25, zoom / 75));
  useEffect(() => {
    if (!doc) return;
    let disposed = false;
    let render: RenderTask | undefined;
    async function paint(document: PDFDocumentProxy) {
      const sheet = await document.getPage(page);
      const target = canvas.current;
      if (!target || disposed) return;
      const viewport = sheet.getViewport({ scale });
      target.width = Math.ceil(viewport.width);
      target.height = Math.ceil(viewport.height);
      render = sheet.render({ canvas: target, viewport });
      await render.promise;
      if (!disposed) setRendered(page);
    }
    void paint(doc).catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => {
      disposed = true;
      render?.cancel();
    };
  }, [doc, page, scale]);

  if (failed) {
    return (
      <div role="alert" className="grid min-h-0 flex-1 place-items-center overflow-auto p-4">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-hairline bg-surface p-6 text-center shadow-e1">
          <FileWarning className="text-danger" size={28} aria-hidden />
          <p className="font-bold">Couldn’t load the PDF preview.</p>
          <Button onClick={retry}>
            <RefreshCw /> Retry preview
          </Button>
        </div>
      </div>
    );
  }

  return (
    <section aria-label="PDF pages" className="flex min-h-0 flex-1 flex-col">
      <DocumentViewport view={view} pages={doc?.numPages ?? 0}>
        <div className="relative aspect-[794/1123]">
          {rendered !== page && (
            <div
              role="status"
              className="absolute inset-x-0 top-8 flex items-center justify-center gap-2 text-sm font-semibold text-[#234ced]"
            >
              <Loader2 className="motion-safe:animate-spin" size={18} aria-hidden />
              {doc ? `Loading page ${page}…` : "Preparing PDF…"}
            </div>
          )}
          <canvas
            ref={canvas}
            aria-label={`PDF page ${page}`}
            className="block h-full w-full bg-white"
            hidden={rendered !== page}
          />
        </div>
      </DocumentViewport>
    </section>
  );
}
