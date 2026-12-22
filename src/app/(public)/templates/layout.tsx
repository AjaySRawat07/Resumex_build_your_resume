import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildResumixMetadata } from "@/lib/seo";

export const metadata: Metadata = buildResumixMetadata({
  title: "20 A4 Resume Templates",
  description:
    "Browse 20 A4 templates for student, developer, creative and executive resumes. Choose a style and preview your colours.",
  path: "/templates",
});

export default function TemplatesLayout({ children }: { children: ReactNode }) {
  return children;
}
