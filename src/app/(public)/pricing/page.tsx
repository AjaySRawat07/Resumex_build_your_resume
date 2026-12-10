import { Check, Sparkles } from "lucide-react";
import { cn } from "cn";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const PRICING_TIERS = [
  {
    name: "Starter",
    price: "$0",
    cadence: "forever",
    description: "Build your Master Resume and check ATS compatibility with no login required.",
    ctaLabel: "Try Free Sandbox",
    ctaHref: "/onboarding",
    featured: false,
    features: [
      "1 Master Resume + public share link",
      "Free AI ATS Resume Checker",
      "20 ATS-verified templates",
      "Selectable vector PDF export",
    ],
  },
  {
    name: "Pro Job Hunter",
    price: "$12",
    cadence: "per month",
    description: "Planned tier for unlimited job-tailored resume variants, AI bullet rewrites, and cover letters.",
    ctaLabel: "Try Free Preview",
    ctaHref: "/onboarding",
    featured: true,
    features: [
      "Unlimited job-tailored resume variants",
      "Gemini 2.5 Flash JD keyword customizer",
      "AI Bullet Impact Enhancer with 1-click apply",
      "All 20 templates unlocked in preview",
    ],
  },
  {
    name: "Career Coach",
    price: "$39",
    cadence: "per month",
    description: "Planned team tier for managing multiple candidate hubs and review links.",
    ctaLabel: "Explore Resume Hub",
    ctaHref: "/dashboard",
    featured: false,
    features: [
      "Up to 25 candidate resume hubs",
      "Bulk ATS diagnostics & score reports",
      "Priority AI generation throughput",
      "Custom public link branding",
    ],
  },
];

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
          Preview: billing not enabled
        </span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-5xl dark:text-white">
          Planned Pricing Tiers
        </h1>
        <p className="mt-3 text-base text-zinc-600 dark:text-zinc-400">
          Resumix is currently in free preview with no billing enabled. All 20
          templates and daily AI actions are available to test without payment.
        </p>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {PRICING_TIERS.map((tier) => (
          <div
            key={tier.name}
            className={cn(
              "flex flex-col justify-between rounded-2xl bg-card p-7 transition-all duration-200",
              tier.featured
                ? "border-2 border-[#4F46E5] shadow-[0_24px_60px_-15px_rgba(79,70,229,0.2)]"
                : "border border-zinc-200/80 shadow-card hover:shadow-card-hover dark:border-zinc-800"
            )}
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                  {tier.name}
                </h2>
                {tier.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300">
                    <Sparkles className="h-3 w-3" />
                    Most Popular
                  </span>
                )}
              </div>

              <div className="mt-2">
                <span className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                  Preview: billing not enabled
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-mono text-4xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                  {tier.price}
                </span>
                <span className="text-xs text-zinc-500">/ {tier.cadence}</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {tier.description}
              </p>

              <ul className="mt-6 space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
                {tier.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              {tier.featured ? (
                <ShimmerButton href={tier.ctaHref} className="h-11 w-full">
                  {tier.ctaLabel}
                </ShimmerButton>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  className="h-11 w-full rounded-xl border-zinc-300 font-semibold shadow-2xs dark:border-zinc-700"
                >
                  <Link href={tier.ctaHref}>{tier.ctaLabel}</Link>
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
