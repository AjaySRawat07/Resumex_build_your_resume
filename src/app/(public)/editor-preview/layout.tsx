import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "AI Resume Editor — Live A4 Studio",
  description:
    "Edit your A4 resume live with 20 templates, real-PDF ATS X-Ray inspection, Fit to One Page tuning, and instant vector PDF export.",
  path: "/editor-preview",
});

export default function EditorPreviewLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
