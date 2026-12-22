"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

function Placeholder() {
  return (
    <div
      className="grid grid-cols-2 gap-3 pt-[68px] sm:gap-5 md:grid-cols-3 lg:grid-cols-4 md:max-lg:[&>*:last-child]:hidden"
      aria-label="Loading templates"
    >
      {[1, 2, 3, 4].map((id) => (
        <Skeleton key={id} className="aspect-[.78] rounded-2xl" />
      ))}
    </div>
  );
}

const Gallery = dynamic(
  () =>
    import("@/components/templates/TemplateShowcaseGrid").then(
      (mod) => mod.TemplateShowcaseGrid
    ),
  {
    ssr: false,
    loading: Placeholder,
  }
);

export function LazyHomeTemplateShowcase() {
  return (
    <Suspense fallback={<Placeholder />}>
      <Gallery home />
    </Suspense>
  );
}
