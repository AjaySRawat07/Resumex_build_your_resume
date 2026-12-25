import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, FileDown, LayoutTemplate, ScanLine, Sparkles } from "lucide-react";
import { Waves } from "@/components/shared/Waves";
import { buildResumixMetadata } from "@/lib/seo";
import { USER_DAILY_AI_LIMIT } from "@/server/ai/rateLimit";
import { GUEST_FREE_REVIEW_LIMIT } from "@/server/security/guest-scan-limit";
import { TEMPLATE_REGISTRY } from "@/components/templates/registry";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = buildResumixMetadata({
  title: "Pricing — Free preview",
  description:
    "Review free resume checks, daily AI limits and what is included during the Resumix preview.",
  path: "/pricing",
});

const features = [
  { icon: ScanLine, label: `${GUEST_FREE_REVIEW_LIMIT} guest resume checks` },
  { icon: Sparkles, label: `${USER_DAILY_AI_LIMIT} daily AI actions per account` },
  { icon: LayoutTemplate, label: `${TEMPLATE_REGISTRY.length} resume templates` },
  { icon: FileDown, label: "PDF preview and download" },
];

export default function PricingPage() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto my-7 grid w-[92%] max-w-[920px] overflow-hidden rounded-3xl border border-hairline bg-surface shadow-e2 sm:my-14 md:grid-cols-[0.9fr_1.1fr] lg:my-20">
      <div className="relative isolate overflow-hidden bg-[#234ced] px-6 py-8 text-white sm:p-10">
        <div className="absolute inset-x-0 bottom-0 -z-10 h-2/3">
          <Waves />
        </div>
        <h1 className="text-[36px] sm:text-[44px] lg:text-[48px]">Free preview</h1>
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold sm:text-base">
          <Check className="text-[var(--highlight)]" size={20} strokeWidth={3} aria-hidden />
          No payment required
        </p>
      </div>
      <div className="px-5 py-6 sm:p-9">
        <h2 className="text-xl sm:text-2xl">What’s included</h2>
        <ul className="my-3 divide-y divide-hairline">
          {features.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-3 py-3 text-sm font-semibold sm:gap-4 sm:text-base"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-tint text-accent-ink">
                <Icon size={20} aria-hidden />
              </span>
              {label}
            </li>
          ))}
        </ul>
        <div className="grid gap-2">
          <Button asChild size="lg">
            <Link href="/ats-checker">
              Check my resume <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/templates">Browse templates</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
