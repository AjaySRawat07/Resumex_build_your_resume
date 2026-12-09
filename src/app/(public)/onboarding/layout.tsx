import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "Guided Resume Setup — Start in 4 Easy Steps",
  description:
    "Pick your career goal, experience level, target role, and optimal ATS template structure in under a minute — zero login required.",
  path: "/onboarding",
});

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return children;
}
