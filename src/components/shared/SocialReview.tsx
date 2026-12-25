import Link from "next/link";
import { ArrowRight, ContactRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const title = "Social Profile Review (LinkedIn & Naukri)";

export function SocialReview({ navigation = false }: { navigation?: boolean }) {
  if (navigation) {
    return (
      <Link
        href="/profile-review"
        className="flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-ink transition-colors hover:bg-surface-subtle hover:text-accent-ink"
      >
        <ContactRound className="size-4 shrink-0" aria-hidden="true" />
        <span>Profile review</span>
      </Link>
    );
  }

  return (
    <Card
      role="region"
      aria-labelledby="social-review-title"
      elevation="1"
      className="mt-8 bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ContactRound
            className="size-5 text-accent-ink"
            aria-hidden="true"
          />
          <h2
            id="social-review-title"
            className="text-lg font-bold text-ink"
          >
            {title}
          </h2>
        </div>
        <Button asChild size="sm">
          <Link href="/profile-review">
            Open Profile review <ArrowRight size={15} aria-hidden />
          </Link>
        </Button>
      </div>
      <ul className="mt-3 flex list-inside list-disc flex-wrap gap-x-6 gap-y-1 text-sm text-ink-muted">
        <li>Reproducible Resumix profile score</li>
        <li>Grounded section corrections</li>
        <li>Side-by-side diff and copy updates</li>
      </ul>
    </Card>
  );
}
