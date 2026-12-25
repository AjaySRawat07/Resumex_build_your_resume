"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, PencilLine, Text } from "lucide-react";
import { usePublicSession } from "@/components/layout/PublicSession";
import { Button } from "@/components/ui/button";
import { SegmentPicker } from "@/components/ui/segment-picker";
import { HERO_DEMO_REWRITE } from "@/config/sample-data";
import { loginPath } from "@/lib/access";

export function HeroActions() {
  const {
    session: { authenticated, guestAllowance },
  } = usePublicSession();
  const left = guestAllowance?.remaining;
  return (
    <div className="mt-7">
      <div className="flex flex-col gap-3 min-[450px]:flex-row min-[900px]:max-[960px]:[&>a]:px-4">
        <Button size="lg" asChild className="gap-3 px-6">
          <Link href={left === 0 ? loginPath("/ats-checker") : "/ats-checker"} prefetch={false}>
            {left === 0 ? "Sign in to check" : "Check my resume"}{" "}
            <ArrowRight className="size-5" />
          </Link>
        </Button>
        <Button size="lg" variant="outline" asChild className="px-6">
          <Link
            href={authenticated ? "/onboarding" : loginPath("/onboarding")}
            prefetch={false}
          >
            Build a resume
          </Link>
        </Button>
      </div>
      <p
        className="mt-4 flex min-h-5 items-center gap-2 text-[13px] font-semibold text-ink-muted"
        aria-live="polite"
      >
        <CircleCheck size={16} className="text-signal" aria-hidden />
        {authenticated ? (
          "Save your edits and export a PDF."
        ) : (
          <span>
            {left !== undefined && `${left} free ${left === 1 ? "check" : "checks"} left. `}Sign
            in to build.
          </span>
        )}
      </p>
    </div>
  );
}

export function RewriteExample() {
  const [version, setVersion] = useState<"before" | "after">("after");
  return (
    <div className="rounded-2xl border border-hairline bg-canvas p-5 shadow-e1 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg">Sample edit</h3>
        <div className="w-56 max-w-full">
          <SegmentPicker
            label="Sample bullet point"
            value={version}
            options={[
              { value: "before", label: "Before", icon: Text },
              { value: "after", label: "After", icon: PencilLine },
            ]}
            onChange={setVersion}
          />
        </div>
      </div>
      <p className="mt-4 min-h-20 text-base leading-relaxed" aria-live="polite">
        {version === "before" ? HERO_DEMO_REWRITE.weakBullet : HERO_DEMO_REWRITE.strongBullet}
      </p>
    </div>
  );
}
