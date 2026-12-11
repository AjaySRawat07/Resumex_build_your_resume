import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "20 A4 Resume Templates — 8 Layout Engines",
  description:
    "Browse 20 customizable A4 resume templates across 8 layout engines — including measured ATS-safe linear classics, developer layouts, student CVs, and modern executive formats.",
  path: "/templates",
});

export default function TemplatesLayout({ children }: { children: ReactNode }) {
  return children;
}
