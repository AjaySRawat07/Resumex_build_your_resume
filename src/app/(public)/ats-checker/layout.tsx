import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "Free AI ATS Resume Checker — Instant PDF Parse & Match Score",
  description:
    "Upload your existing PDF resume and target Job Description to get an instant AI ATS compatibility score, keyword gap analysis, and 1-click fixes.",
  path: "/ats-checker",
});

export default function AtsCheckerLayout({ children }: { children: ReactNode }) {
  return children;
}
