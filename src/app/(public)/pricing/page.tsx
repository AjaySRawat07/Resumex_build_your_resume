import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "cn";
import { buildResumixMetadata } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = buildResumixMetadata({
  title: "Planned Pricing Tiers — Free Preview Mode",
  description:
    "Resumix is currently in free preview with no billing enabled. Test all 20 A4 resume templates, live ATS X-Ray, and daily AI actions without payment.",
  path: "/pricing",
});

const PRICING_TIERS = [
  {
    name: "Starter",
    price: "$0",
    cadence: "forever",
    description:
      "Build your master resume and check ATS compatibility with zero login required.",
    ctaLabel: "Try free sandbox",
    ctaHref: "/onboarding",
    featured: false,
    features: [
      "1 master resume + public share link",
      "Free AI ATS resume checker",
      "20 ATS-verified A4 templates",
      "Selectable vector PDF export",
    ],
  },
  {
    name: "Pro Job Hunter",
    price: "$12",
    cadence: "per month",
    description:
      "Planned tier for unlimited job-tailored variants, AI bullet rewrites, and cover letters.",
    ctaLabel: "Try free preview",
    ctaHref: "/onboarding",
    featured: true,
    features: [
      "Unlimited job-tailored resume variants",
      "Hybrid deterministic + Gemini Flash JD keyword customizer",
      "AI bullet impact enhancer with 1-click apply",
      "All 20 templates unlocked in preview",
    ],
  },
  {
    name: "Career Coach",
    price: "$39",
    cadence: "per month",
    description:
      "Planned team tier for managing multiple candidate hubs and review links.",
    ctaLabel: "Explore resume hub",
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
    <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
      <header className="mx-auto max-w-2xl text-center">
        <Badge variant="warn">Preview: billing not enabled</Badge>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Planned pricing tiers
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          Resumix is currently in free preview with no billing enabled. All 20
          templates and daily AI actions are open to test without payment.
        </p>
      </header>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {PRICING_TIERS.map((tier) => (
          <section
            key={tier.name}
            className={cn(
              "flex flex-col justify-between rounded-lg border bg-surface p-7 transition-[box-shadow,transform] duration-200",
              tier.featured
                ? "border-2 border-accent-ink shadow-e3"
                : "border-hairline shadow-e1 hover:-translate-y-0.5 hover:shadow-e2"
            )}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {tier.name}
                </h2>
                {tier.featured && <Badge variant="accent">Planned flagship</Badge>}
              </div>

              <div className="mt-2">
                <Badge variant="secondary">Preview: billing not enabled</Badge>
              </div>

              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-ink">
                  {tier.price}
                </span>
                <span className="text-xs text-ink-muted">/ {tier.cadence}</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {tier.description}
              </p>

              <ul className="mt-6 space-y-3 border-t border-hairline pt-6">
                {tier.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-sm text-ink"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-signal"
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Button
                asChild
                variant={tier.featured ? "accent" : "outline"}
                size="lg"
                className="w-full"
              >
                <Link href={tier.ctaHref}>{tier.ctaLabel}</Link>
              </Button>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
