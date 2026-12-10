import type { Metadata } from "next";
import { HomeLandingClient } from "@/components/landing/HomeLandingClient";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "Resumix — Build an ATS-Ready Resume in Minutes",
  description:
    "Create ATS-optimized resumes without signing up. Tailor job-specific variants with hybrid deterministic + Gemini Flash AI scoring, switch between 20 templates, and export crisp vector PDFs.",
  path: "/",
});

export default function HomePage() {
  return <HomeLandingClient />;
}
