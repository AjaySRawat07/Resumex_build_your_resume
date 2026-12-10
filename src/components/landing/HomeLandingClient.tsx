"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Globe,
  LayoutTemplate,
  Palette,
  Plus,
  Sparkles,
  Target,
  Upload,
  Wand2,
} from "lucide-react";
import { cn } from "cn";
import { HERO_COLOR_THEMES } from "@/config/navigation";
import { PERSONA_SEEDS } from "@/types/resume";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import {
  getTemplateFromRegistry,
  TEMPLATE_REGISTRY,
  type TemplateGalleryCategory,
} from "@/components/templates/registry";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { TemplateShowcaseGrid } from "@/components/templates/TemplateShowcaseGrid";
import { FadeIn } from "@/components/motion/FadeIn";
import { NumberTicker } from "@/components/motion/NumberTicker";
import { ShimmerButton } from "@/components/motion/ShimmerButton";

const PRODUCT_HIGHLIGHTS = [
  "20 A4 Templates",
  "Selectable Vector PDF",
  "Gemini 2.5 Flash",
  "Zero-Login Sandbox",
  "Shareable /r/ Links",
] as const;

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

function TinyLayoutIcon({
  index,
  accent,
  active,
}: {
  index: number;
  accent: string;
  active: boolean;
}) {
  return (
    <span
      className={cn(
        "flex h-6.5 w-5 flex-col justify-between rounded-[4px] border bg-white p-0.5 transition-all",
        active
          ? "border-[#4F46E5] ring-1 ring-[#4F46E5]/30"
          : "border-zinc-200 opacity-80 hover:opacity-100"
      )}
    >
      {index === 1 || index === 3 ? (
        <span className="grid h-full grid-cols-[38%_1fr] gap-0.5">
          <span className="rounded-[1px]" style={{ backgroundColor: accent }} />
          <span className="flex flex-col gap-0.5 pt-0.5">
            <span className="h-0.5 w-full rounded bg-zinc-700" />
            <span className="h-0.5 w-4/5 rounded bg-zinc-400" />
            <span className="h-0.5 w-full rounded bg-zinc-300" />
          </span>
        </span>
      ) : index === 0 ? (
        <span className="flex h-full flex-col gap-0.5 pt-0.5">
          <span className="mx-auto h-0.5 w-3 rounded bg-zinc-800" />
          <span className="h-px w-full bg-zinc-300" />
          <span className="h-0.5 w-full rounded bg-zinc-400" />
          <span className="h-0.5 w-4/5 rounded bg-zinc-300" />
        </span>
      ) : (
        <span className="relative flex h-full flex-col gap-0.5 pl-1 pt-0.5">
          <span
            className="absolute inset-y-0 left-0 w-0.5 rounded-l-[1px]"
            style={{ backgroundColor: accent }}
          />
          <span
            className="h-0.5 w-2.5 rounded"
            style={{ backgroundColor: accent }}
          />
          <span className="h-0.5 w-full rounded bg-zinc-400" />
          <span className="h-0.5 w-4/5 rounded bg-zinc-300" />
        </span>
      )}
    </span>
  );
}

interface FeatureRowItem {
  icon: typeof LayoutTemplate;
  title: string;
  description: string;
}

function AlternatingFeatureBlock({
  heading,
  items,
  ctaLabel,
  ctaHref,
  visual,
  visualLeft = false,
}: {
  heading: string;
  items: FeatureRowItem[];
  ctaLabel: string;
  ctaHref: string;
  visual: ReactNode;
  visualLeft?: boolean;
}) {
  return (
    <FadeIn>
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div
          className={cn(
            "space-y-5 lg:col-span-6",
            visualLeft && "lg:order-2"
          )}
        >
          <h2 className="text-[28px] font-extrabold leading-tight tracking-[-0.025em] text-[#0F172A] sm:text-[34px] dark:text-white">
            {heading}
          </h2>

          <div className="space-y-4">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200/90 bg-white text-[#4F46E5] shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-indigo-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-[#475569] dark:text-zinc-400">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-1">
            <ShimmerButton href={ctaHref} size="md">
              {ctaLabel}
            </ShimmerButton>
          </div>
        </div>

        <div className={cn("lg:col-span-6", visualLeft && "lg:order-1")}>
          {visual}
        </div>
      </div>
    </FadeIn>
  );
}

export function HomeLandingClient() {
  const { templateId, accentColor, setTemplateId, setAccentColor } =
    useGuestResumeStore();

  const activeEntry = getTemplateFromRegistry(templateId);
  const currentIdx = Math.max(
    0,
    TEMPLATE_REGISTRY.findIndex((t) => t.id === activeEntry.id)
  );

  const handleCycleTemplate = () => {
    const next = TEMPLATE_REGISTRY[(currentIdx + 1) % TEMPLATE_REGISTRY.length];
    setTemplateId(next.id);
    setAccentColor(next.defaultAccentColor);
  };

  return (
    <main className="overflow-x-hidden bg-[#FAF9F6] dark:bg-background">
      {/* 1. Hero Section */}
      <section className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pt-5 pb-12 sm:px-6 lg:grid-cols-12 lg:pt-8 lg:pb-16">
        {/* Left Column */}
        <div className="space-y-5 lg:col-span-6">
          <span className="inline-flex rounded-full bg-[#EFEAE2] px-4 py-1.5 text-[13px] font-medium text-[#334155] dark:bg-zinc-800 dark:text-zinc-200">
            No Login Required to Try
          </span>

          <div className="space-y-3.5">
            <h1 className="max-w-[540px] text-[34px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[48px] xl:text-[54px] dark:text-white">
              Build an ATS-Ready Resume in Minutes
            </h1>
            <p className="max-w-[430px] text-[16px] leading-[1.55] text-[#475569] sm:text-[16.5px] dark:text-zinc-400">
              Use AI-powered suggestions to tailor your resume for any job and
              beat the screeners.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link
              href="/onboarding"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#4F46E5] px-5.5 text-[14px] font-semibold text-white shadow-[0_8px_20px_-4px_rgba(79,70,229,0.45)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#4338CA]"
            >
              <span>Create New Resume</span>
              <Plus className="h-4 w-4" />
            </Link>

            <Link
              href="/ats-checker"
              className="inline-flex h-11 items-center rounded-lg border border-[#D8D3C8] bg-[#F7F4ED] px-5.5 text-[14px] font-medium text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Upload Existing PDF
            </Link>
          </div>

          <div className="space-y-2.5 pt-1">
            <p className="text-[13.5px] font-medium text-[#334155] dark:text-zinc-300">
              Quick Color themes
            </p>
            <div className="flex items-center gap-3">
              {HERO_COLOR_THEMES.map((swatch) => {
                const isActive = accentColor === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={`Select ${swatch.label} color theme`}
                    onClick={() => setAccentColor(swatch.hex)}
                    className={cn(
                      "h-8 w-8 cursor-pointer rounded-full transition-transform duration-150 hover:scale-105 focus-visible:outline-none",
                      isActive &&
                        "ring-2 ring-[#4F46E5] ring-offset-2 ring-offset-[#FAF9F6] dark:ring-offset-background"
                    )}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column — Live Interactive Template Preview */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="relative w-full max-w-[415px]">
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.12 }}
              className="absolute right-2 top-14 z-20 rounded-xl bg-[#10B981] px-4 py-2 text-white shadow-[0_14px_30px_-6px_rgba(16,185,129,0.45)] sm:-right-8"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/95">
                <span>Live A4 Preview</span>
                <LayoutTemplate className="h-3.5 w-3.5" />
              </div>
              <div className="mt-0.5 text-[22px] font-extrabold leading-none tracking-tight">
                <NumberTicker value={TEMPLATE_REGISTRY.length} suffix=" Templates" />
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full overflow-hidden rounded-xl border border-zinc-200/80 bg-white shadow-[0_25px_70px_-15px_rgba(15,23,42,0.14)]"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeEntry.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ScaledTemplatePreview
                    templateId={activeEntry.id}
                    data={PERSONA_SEEDS["fullstack-engineer"]}
                    accentColor={accentColor}
                    initialScale={0.52}
                  />
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <div className="mt-4 flex justify-center">
              <div className="inline-flex max-w-full items-center gap-3 rounded-full border border-zinc-200/80 bg-white px-4 py-1.5 text-zinc-900 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
                <div className="flex shrink-0 items-center gap-1.5">
                  {TEMPLATE_REGISTRY.slice(0, 3).map((tpl, idx) => (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-label={`Switch to ${tpl.name}`}
                      onClick={() => {
                        setTemplateId(tpl.id);
                        setAccentColor(tpl.defaultAccentColor);
                      }}
                      className="cursor-pointer focus-visible:outline-none"
                    >
                      <TinyLayoutIcon
                        index={idx}
                        accent={accentColor}
                        active={activeEntry.id === tpl.id}
                      />
                    </button>
                  ))}
                </div>
                <span className="h-4 w-px shrink-0 bg-zinc-200 dark:bg-zinc-700" />
                <button
                  type="button"
                  onClick={handleCycleTemplate}
                  className="cursor-pointer truncate text-xs font-semibold text-zinc-800 transition-colors hover:text-[#4F46E5] dark:text-zinc-100 dark:hover:text-indigo-400"
                >
                  Change Template ({activeEntry.name})
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Factual Capabilities Strip */}
      <section className="border-y border-zinc-200/70 bg-white/60 dark:border-zinc-800/80 dark:bg-zinc-950/40">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-4 py-7 sm:px-6 md:flex-row">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-zinc-400">
            Built into every workspace
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 sm:gap-x-10">
            {PRODUCT_HIGHLIGHTS.map((item) => (
              <span
                key={item}
                className="text-sm font-bold tracking-tight text-slate-600 dark:text-zinc-300"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Alternating Feature Blocks Matching Screenshot 2 */}
      <section className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 lg:space-y-28 lg:py-24">
        {/* Feature Block 1: Text Left, Studio Visual Right */}
        <AlternatingFeatureBlock
          heading="Create a standout resume in minutes"
          ctaLabel="Design a resume"
          ctaHref="/onboarding"
          items={[
            {
              icon: LayoutTemplate,
              title: "20+ Recruiter-Approved Templates",
              description:
                "Switch cleanly between Classic ATS, FAANG Tech, Student, and Executive Photo CVs with zero reformatting.",
            },
            {
              icon: Palette,
              title: "Instant Photo & Theme Customization",
              description:
                "Upload a headshot or let crisp initials auto-render while tuning accent palettes to fit the role.",
            },
            {
              icon: Upload,
              title: "1-Click PDF Import",
              description:
                "Drop any existing PDF resume to extract structured experience, education, and skills in seconds.",
            },
          ]}
          visual={
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.12)] sm:p-5 dark:border-zinc-800 dark:bg-card">
              <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                {/* Mini Dark Tool Rail */}
                <div className="hidden rounded-xl bg-[#0F172A] p-3 text-slate-300 sm:flex sm:flex-col sm:justify-between">
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                      Resumix Studio
                    </p>
                    {[
                      "Templates",
                      "Profile Photo",
                      "Experience",
                      "Skills",
                      "Education",
                    ].map((tab, idx) => (
                      <div
                        key={tab}
                        className={cn(
                          "rounded-md px-2 py-1 text-[11px] font-medium",
                          idx === 0
                            ? "bg-[#4F46E5] text-white"
                            : "text-slate-400"
                        )}
                      >
                        {tab}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 pt-4">
                    {["#4F46E5", "#10B981", "#2563EB", "#5B2A51"].map((c) => (
                      <span
                        key={c}
                        className="h-3.5 w-3.5 rounded-full border border-white/20"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div className="rounded-xl border border-zinc-200/80 bg-[#FAF9F6] p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="mx-auto max-w-[260px] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-md">
                    <ScaledTemplatePreview
                      templateId="modern-slate-photo"
                      data={PERSONA_SEEDS["fullstack-engineer"]}
                      accentColor="#3F5E6B"
                      initialScale={0.33}
                    />
                  </div>
                </div>
              </div>
            </div>
          }
        />

        {/* Feature Block 2: Visual Left, Text Right */}
        <AlternatingFeatureBlock
          visualLeft
          heading="Share your resume your way"
          ctaLabel="Explore Templates"
          ctaHref="/templates"
          items={[
            {
              icon: Download,
              title: "Download ATS-Safe Vector PDF",
              description:
                "Export clean machine-selectable PDFs built directly with @react-pdf/renderer so parser bots read every word.",
            },
            {
              icon: Globe,
              title: "Send a Live Recruiter Link (/r/your-name)",
              description:
                "Toggle a distraction-free public web link in one click with OpenGraph metadata and instant PDF download.",
            },
            {
              icon: FileText,
              title: "Generate Tailored Cover Letters",
              description:
                "Draft cohesive role-specific cover letters directly from any job-tailored variant inside your hub.",
            },
          ]}
          visual={
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-gradient-to-br from-[#F0F4F8] to-[#FAF9F6] p-5 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.12)] sm:p-7 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950">
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:items-start">
                <div className="w-[185px] shrink-0 overflow-hidden rounded-xl border-4 border-[#0F172A] bg-white shadow-xl">
                  <ScaledTemplatePreview
                    templateId="navy-executive-sidebar"
                    data={PERSONA_SEEDS["product-manager"]}
                    accentColor="#123458"
                    initialScale={0.23}
                  />
                </div>

                {/* Floating Export & Share Menu Card */}
                <div className="w-full max-w-[230px] space-y-2.5 rounded-xl border border-zinc-200/90 bg-white p-3.5 shadow-lg dark:border-zinc-800 dark:bg-card">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Export &amp; Share
                  </p>
                  <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-[#EEF2FF]/70 px-3 py-2 dark:border-indigo-900 dark:bg-indigo-950/50">
                    <div>
                      <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                        PDF Standard
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Selectable ATS text
                      </p>
                    </div>
                    <Check className="h-4 w-4 text-[#4F46E5]" />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/40">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                        /r/maya-patel
                      </p>
                      <p className="text-[10px] text-emerald-600/80">
                        Sample Share Link
                      </p>
                    </div>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                  </div>
                  <div className="rounded-lg bg-[#4F46E5] px-3 py-2 text-center text-xs font-semibold text-white">
                    Download Vector PDF
                  </div>
                </div>
              </div>
            </div>
          }
        />

        {/* Feature Block 3: Text Left, Gemini AI Match Visual Right */}
        <AlternatingFeatureBlock
          heading="Beat every ATS screener with Gemini AI"
          ctaLabel="Try Free ATS Checker"
          ctaHref="/ats-checker"
          items={[
            {
              icon: Target,
              title: "Real-Time Job Description Match Score",
              description:
                "Compare your resume side by side with target role requirements to surface keyword, formatting, and impact gaps.",
            },
            {
              icon: Sparkles,
              title: "1-Click Missing Keyword Insertion",
              description:
                "See missing stack keywords immediately and add verified skills straight to your resume with one tap.",
            },
            {
              icon: Wand2,
              title: "XYZ Impact Bullet Rewriter",
              description:
                "Transform passive task lines into quantified X-by-Y-via-Z engineering metrics grounded in your actual experience.",
            },
          ]}
          visual={
            <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.12)] sm:p-6 dark:border-zinc-800 dark:bg-card">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-[#10B981] bg-emerald-50 font-mono text-xs font-extrabold text-[#10B981] dark:bg-emerald-950/50">
                    ATS
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                      Sample AI Workflow Preview
                    </p>
                    <p className="text-xs text-slate-500">
                      Northstar Cloud — Full-Stack Engineer (Sample)
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#10B981] dark:bg-emerald-950/50">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Gemini 2.5
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Sample Keyword Gap Pills
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["Playwright +", "PostgreSQL +", "CI/CD +"].map(
                      (kw) => (
                        <span
                          key={kw}
                          className="rounded-full border border-indigo-200 bg-[#EEF2FF] px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5] dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
                        >
                          {kw}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Sample Grounded XYZ Rewrite
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#0F172A] dark:text-zinc-200">
                    “Automated CI/CD deployment checks in GitHub Actions,
                    cutting release turnaround by [X%] without fabricating
                    unverified metrics.”
                  </p>
                </div>
              </div>
            </div>
          }
        />
      </section>

      {/* 4. Start Inspired Embedded 10-Template Showcase Grid */}
      <section className="border-t border-zinc-200/70 bg-white/70 py-16 sm:py-20 dark:border-zinc-800/80 dark:bg-zinc-950/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <FadeIn>
            <div className="mx-auto mb-9 max-w-2xl text-center">
              <h2 className="text-[30px] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-[38px] dark:text-white">
                Start inspired
              </h2>
              <p className="mt-2 text-[15px] text-[#475569] dark:text-zinc-400">
                Get a headstart with free ATS-ready templates you can customize
                in a few clicks.
              </p>
            </div>

            <Suspense
              fallback={
                <div className="h-80 rounded-2xl border border-zinc-200/80 bg-white" />
              }
            >
              <TemplateShowcaseGrid
                categories={HOME_SHOWCASE_CATEGORIES}
                maxItems={10}
                showColorOverride={false}
                gridClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
              />
            </Suspense>

            <div className="mt-10 flex justify-center">
              <ShimmerButton href="/templates" size="lg">
                <span>Browse all 20 templates</span>
                <ArrowRight className="h-4 w-4" />
              </ShimmerButton>
            </div>
          </FadeIn>
        </div>
      </section>
    </main>
  );
}
