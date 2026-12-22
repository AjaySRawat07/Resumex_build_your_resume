import { Suspense } from "react";
import { GallerySkeleton } from "@/components/templates/GallerySkeleton";
import { TEMPLATE_REGISTRY } from "@/components/templates/registry";
import { TemplateShowcaseGrid } from "@/components/templates/TemplateShowcaseGrid";

export default function TemplatesGalleryPage() {
  return (
    <main className="mx-auto w-[92%] max-w-[1216px] py-10 sm:py-14">
      <h1 className="text-3xl sm:text-[40px]">Resume templates</h1>
      <p className="mt-2 mb-7 text-ink-muted">
        Preview {TEMPLATE_REGISTRY.length} layouts and choose a colour.
      </p>
      <Suspense fallback={<GallerySkeleton />}>
        <TemplateShowcaseGrid />
      </Suspense>
    </main>
  );
}
