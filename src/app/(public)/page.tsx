import type { Metadata } from "next";
import { HomeLandingClient } from "@/components/landing/HomeLandingClient";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "Resumix — Build an ATS-Ready Resume in Minutes",
  description:
    "Create ATS-optimized resumes without signing up. Tailor job-specific variants with Gemini 2.5 Flash AI, switch between 6 market-tested templates, and export crisp vector PDFs.",
  path: "/",
});

export default function HomePage() {
  return <HomeLandingClient />;
}
