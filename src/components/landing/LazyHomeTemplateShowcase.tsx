"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { updateGallery } from "@/components/templates/gallery-url";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function Placeholder() {
  return (
    <div
      aria-hidden
      className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 md:max-lg:[&>*:last-child]:hidden"
    >
      {[1, 2, 3, 4].map((id) => (
        <Skeleton key={id} className="aspect-[.76] rounded-2xl" />
      ))}
    </div>
  );
}

const Gallery = dynamic(
  () =>
    import("@/components/templates/TemplateShowcaseGrid").then(
      (mod) => mod.TemplateShowcaseGrid
    ),
  { ssr: false, loading: Placeholder }
);

function Shelf({ total }: { total: number }) {
  const params = useSearchParams();
  const expanded = params.has("category") || params.get("gallery") === "all";
  const shelf = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;
    if (!window.IntersectionObserver) {
      queueMicrotask(() => setReady(true));
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setReady(true);
    });
    observer.observe(shelf.current!);
    return () => observer.disconnect();
  }, [ready]);

  return (
    <div ref={shelf} className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[22px] sm:text-[32px]">Choose a template</h2>
        <Button
          variant="link"
          className="px-0"
          onFocus={() => setReady(true)}
          onClick={() => updateGallery({ gallery: expanded ? null : "all", category: null })}
          aria-expanded={expanded}
        >
          {expanded ? "Show less" : `See all ${total}`} <ArrowRight />
        </Button>
      </div>
      {ready || expanded || params.has("template") ? (
        <Gallery home={expanded ? "all" : "featured"} />
      ) : (
        <Placeholder />
      )}
    </div>
  );
}

export function LazyHomeTemplateShowcase({ total }: { total: number }) {
  return (
    <Suspense fallback={<Placeholder />}>
      <Shelf total={total} />
    </Suspense>
  );
}
