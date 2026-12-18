import { ContactRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const SHOW_SOCIAL_REVIEW_PREVIEW = true;
const title = "Social Profile Review & Rating (LinkedIn, Naukri)";

export function SocialReview({ navigation = false }: { navigation?: boolean }) {
  if (!SHOW_SOCIAL_REVIEW_PREVIEW) return null;
  const badge = <Badge variant="secondary">Coming Soon</Badge>;

  if (navigation)
    return (
      <span
        aria-disabled="true"
        aria-label={title}
        role="group"
        className="flex cursor-not-allowed flex-wrap items-center gap-1.5 px-2 py-2 text-xs text-ink-muted"
      >
        <ContactRound className="size-4" aria-hidden="true" />
        <span>
          Social Profile Review
          <span className="sr-only"> &amp; Rating (LinkedIn, Naukri)</span>
        </span>
        {badge}
      </span>
    );

  return (
    <Card
      role="group"
      aria-labelledby="social-review-title"
      aria-disabled="true"
      elevation="0"
      className="mt-8 cursor-not-allowed border-dashed bg-surface-subtle p-5 text-ink-muted"
    >
      <div className="flex flex-wrap items-center gap-2">
        <ContactRound className="size-5" aria-hidden="true" />
        <h2
          id="social-review-title"
          className="font-display text-lg font-semibold"
        >
          {title}
        </h2>
        {badge}
      </div>
      <ul className="mt-3 flex list-inside list-disc flex-wrap gap-x-6 gap-y-1 text-sm">
        <li>Profile score</li>
        <li>Corrections</li>
        <li>Enhancement suggestions</li>
      </ul>
    </Card>
  );
}
