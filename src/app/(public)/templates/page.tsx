import { Suspense } from "react";
import { GallerySkeleton } from "@/components/templates/GallerySkeleton";
import { TemplateShowcaseGrid } from "@/components/templates/TemplateShowcaseGrid";

export default function TemplatesGalleryPage() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-[92%] max-w-[1216px] py-10 sm:py-14">
      <h1 className="mb-5 text-3xl sm:mb-7 sm:text-[40px]">Resume templates</h1>
      <Suspense fallback={<GallerySkeleton />}>
        <TemplateShowcaseGrid />
      </Suspense>
    </main>
  );
}
