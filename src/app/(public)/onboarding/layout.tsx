import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "Guided Resume Setup — Start in 4 Easy Steps",
  description: "Choose your goal, experience, target role and resume template.",
  path: "/onboarding",
});

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return children;
}
