import { Suspense } from "react";
import { TEMPLATE_REGISTRY } from "@/components/templates/registry";
import { TemplateShowcaseGrid } from "@/components/templates/TemplateShowcaseGrid";
import { Skeleton } from "@/components/ui/skeleton";

export default function TemplatesGalleryPage() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-canvas">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
        <header className="mb-8 space-y-2 border-b border-hairline pb-6">
          <p className="font-mono text-xs font-medium text-ink-muted">
            {TEMPLATE_REGISTRY.length} A4 templates · 8 layout engines · Free to
            customize
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Choose Your Resume Template
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-muted">
            Filter by style or industry, test accent inks live, and open any
            layout directly in the guest editor without signing up.
          </p>
        </header>

        <h2 className="sr-only">Browse templates by category</h2>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <Skeleton key={idx} className="h-80 rounded-lg" />
              ))}
            </div>
          }
        >
          <TemplateShowcaseGrid showRecommendationBanner showColorOverride />
        </Suspense>
      </div>
    </main>
  );
}
