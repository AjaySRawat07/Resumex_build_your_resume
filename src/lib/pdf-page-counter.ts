"use client";

import React from "react";
import type { DocumentProps } from "@react-pdf/renderer";
import {
  executeFitToOnePagePlan,
  type FitProgressUpdate,
  type FitToOnePageResult,
} from "@/lib/fit-to-one-page";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";

/**
 * Generates the real exported vector PDF in the browser and reads its exact
 * `numPages` using lazy-loaded `pdfjs-dist` (zero static imports in initial bundle).
 */
export async function measureRealPdfPageCount({
  data,
  templateId,
  accentColor,
  designConfig,
}: {
  data: ResumeData;
  templateId: string;
  accentColor?: string;
  designConfig?: Partial<ResumeDesignConfig> | null;
}): Promise<{ pageCount: number; byteLength: number }> {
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
    return {
      pageCount: pdfDoc.numPages,
      byteLength: bytes.byteLength,
    };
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

/**
 * Runs the real-PDF Fit to One Page loop in the browser (at most 6 attempts),
 * keeping `@react-pdf/renderer` and `pdfjs-dist` dynamically loaded on demand.
 */
export async function runBrowserFitToOnePage({
  data,
  templateId,
  accentColor,
  designConfig,
  jobDescription,
  onProgress,
  signal,
}: {
  data: ResumeData;
  templateId: string;
  accentColor?: string;
  designConfig: ResumeDesignConfig;
  jobDescription: string;
  onProgress?: (update: FitProgressUpdate) => void;
  signal?: AbortSignal;
}): Promise<FitToOnePageResult> {
  return executeFitToOnePagePlan({
    data,
    designConfig,
    jobDescription,
    onProgress,
    signal,
    measurePageCount: async (candidateDesign) => {
      const { pageCount } = await measureRealPdfPageCount({
        data,
        templateId,
        accentColor,
        designConfig: candidateDesign,
      });
      return pageCount;
    },
  });
}
