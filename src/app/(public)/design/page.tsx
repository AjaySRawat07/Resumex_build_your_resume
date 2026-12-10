import type { Metadata } from "next";
import { DesignShowcaseClient } from "@/components/design/DesignShowcaseClient";

export const metadata: Metadata = {
  title: "Design System",
  description:
    "Internal Resumix design tokens, elevation scale, typography roles, and interactive component states.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  return <DesignShowcaseClient />;
}
