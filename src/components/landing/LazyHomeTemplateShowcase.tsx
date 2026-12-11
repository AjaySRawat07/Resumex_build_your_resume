"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { TemplateGalleryCategory } from "@/components/templates/registry";
import { Skeleton } from "@/components/ui/skeleton";

const HOME_SHOWCASE_CATEGORIES: TemplateGalleryCategory[] = [
  "All Templates",
  "Trending",
  "ATS Simple",
  "Minimalist",
  "Modern",
  "Photo CV",
  "Tech & FAANG",
  "Student",
  "Executive",
];

function ShowcaseSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, idx) => (
        <Skeleton key={idx} className="h-80 rounded-lg" />
      ))}
    </div>
  );
}

const DynamicTemplateShowcaseGrid = dynamic(
  () =>
    import("@/components/templates/TemplateShowcaseGrid").then(
      (mod) => mod.TemplateShowcaseGrid
    ),
  {
    ssr: false,
    loading: () => <ShowcaseSkeleton />,
  }
);

/**
 * Defers downloading and hydrating the below-the-fold template showcase grid on
 * the landing page until the visitor scrolls near it, keeping `/` mobile TBT low.
 */
export function LazyHomeTemplateShowcase() {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (shouldLoad) return;
    const node = anchorRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setShouldLoad(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "360px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad]);

  return (
    <div
      ref={anchorRef}
      style={{
        contentVisibility: "auto",
        containIntrinsicSize: "1200px 760px",
      }}
    >
      {shouldLoad ? (
        <Suspense fallback={<ShowcaseSkeleton />}>
          <DynamicTemplateShowcaseGrid
            categories={HOME_SHOWCASE_CATEGORIES}
            maxItems={8}
            showColorOverride={false}
            showRecommendationBanner={false}
            lazyFromIndex={0}
            gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          />
        </Suspense>
      ) : (
        <ShowcaseSkeleton />
      )}
    </div>
  );
}
