"use client";

import React from "react";
import type { DocumentProps } from "@react-pdf/renderer";
import {
  analyzeExtractedPdfItems,
  type AtsXrayReport,
  type PdfTextItem,
} from "@/lib/ats-xray-analyzer";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";

/**
 * Dynamically generates the real exported vector PDF in the browser and
 * lazy-loads `pdfjs-dist` ONLY when the user requests ATS X-Ray, keeping `pdfjs-dist`
 * completely out of the initial page bundle.
 */
export async function runBrowserAtsXray({
  data,
  templateId,
  accentColor,
  designConfig,
}: {
  data: ResumeData;
  templateId: string;
  accentColor?: string;
  designConfig?: Partial<ResumeDesignConfig> | null;
}): Promise<AtsXrayReport> {
  const [{ pdf }, { ResumePdfDocument }, pdfjs] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/pdf/ResumePdfDocument"),
    import("pdfjs-dist"),
  ]);

  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const docElement = React.createElement(ResumePdfDocument, {
    data,
    templateId,
    accentColor,
    designConfig,
  }) as unknown as React.ReactElement<DocumentProps>;

  const blob = await pdf(docElement).toBlob();
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const loadingTask = pdfjs.getDocument({ data: bytes });
  const pdfDoc = await loadingTask.promise;

  try {
    const collected: PdfTextItem[] = [];
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();

      for (const rawItem of textContent.items) {
        if (!("str" in rawItem)) continue;
        const transform = rawItem.transform ?? [0, 0, 0, 0, 0, 0];
        const fontSize =
          Math.hypot(Number(transform[0]) || 0, Number(transform[1]) || 0) ||
          Math.abs(Number(transform[3]) || 0);

        collected.push({
          str: rawItem.str,
          x: Number(transform[4]) || 0,
          y: Number(transform[5]) || 0,
          width: Number(rawItem.width) || 0,
          fontSize: Number(fontSize.toFixed(1)),
          page: pageNum,
        });
      }
    }

    return analyzeExtractedPdfItems(collected, data, pdfDoc.numPages);
  } finally {
    const closable = pdfDoc as unknown as {
      destroy?: () => Promise<void> | void;
      cleanup?: () => Promise<void> | void;
    };
    if (typeof closable.destroy === "function") {
      await closable.destroy();
    } else if (typeof closable.cleanup === "function") {
      await closable.cleanup();
    }
  }
}
