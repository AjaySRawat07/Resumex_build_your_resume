"use client";

import React from "react";
import type { DocumentProps } from "@react-pdf/renderer";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";

export function buildResumixPdfFilename(fullName?: string): string {
  const safeBase = (fullName ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, "")
    .replace(/\s+/g, "_")
    .replace(/^_+|_+$/g, "");

  return `${safeBase || "Candidate"}_Resumix.pdf`;
}

export interface PdfOptions {
  data: ResumeData;
  templateId?: string;
  accentColor?: string;
  designConfig?: Partial<ResumeDesignConfig> | null;
}

export async function generateResumeBlob({
  data,
  templateId = "white-minimalist-timeline",
  accentColor = "#334155",
  designConfig,
}: PdfOptions): Promise<Blob> {
  const [{ pdf }, { ResumePdfDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./ResumePdfDocument"),
  ]);

  const docElement = React.createElement(ResumePdfDocument, {
    data,
    templateId,
    accentColor,
    designConfig,
  }) as unknown as React.ReactElement<DocumentProps>;

  return pdf(docElement).toBlob();
}

export async function downloadResumePdf({
  fileName,
  ...options
}: PdfOptions & { fileName?: string }): Promise<string> {
  const blob = await generateResumeBlob(options);
  const resolvedName =
    fileName ?? buildResumixPdfFilename(options.data.personalInfo.fullName);

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = resolvedName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);

  return resolvedName;
}
