import { Suspense } from "react";
import { FadeIn } from "@/components/motion/FadeIn";
import { TEMPLATE_REGISTRY } from "@/components/templates/registry";
import { TemplateShowcaseGrid } from "@/components/templates/TemplateShowcaseGrid";

export default function TemplatesGalleryPage() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FAF9F6] dark:bg-background">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <FadeIn>
          <div className="mb-6 space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-[#EEF2FF] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5] dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300">
              {TEMPLATE_REGISTRY.length} Recruiter-Approved Templates
            </div>
            <h1 className="text-[30px] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-[36px] dark:text-white">
              Choose Your Resume Template
            </h1>
            <p className="max-w-2xl text-[15px] text-zinc-600 dark:text-zinc-400">
              Tailored layouts across ATS Classic, Minimalist, Tech &amp; FAANG,
              Student, Photo CV, and Executive formats — customize live with zero
              login required.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="h-96 rounded-2xl border border-zinc-200/80 bg-white/70" />
            }
          >
            <TemplateShowcaseGrid showRecommendationBanner showColorOverride />
          </Suspense>
        </FadeIn>
      </div>
    </main>
  );
}
