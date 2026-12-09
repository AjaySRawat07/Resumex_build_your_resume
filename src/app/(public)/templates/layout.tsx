import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "ATS-Friendly Resume Templates — 6 Curated Layouts",
  description:
    "Browse 6 recruiter-tested resume templates — Harvard ATS Classic, Silicon Tech 1-Page, Modern Minimal, Executive Dual-Column, Combination Hybrid, and Fresher Campus Impact.",
  path: "/templates",
});

export default function TemplatesLayout({ children }: { children: ReactNode }) {
  return children;
}
