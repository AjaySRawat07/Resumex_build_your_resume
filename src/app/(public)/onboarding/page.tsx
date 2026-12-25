"use client";

import { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CircleHelp } from "lucide-react";
import { cn } from "cn";
import {
  EXPERIENCE_LEVELS,
  GOAL_OPTIONS,
  ONBOARDING_STEPS,
  START_MODES,
} from "@/config/onboarding";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import { TaskHeader } from "@/components/layout/TaskHeader";
import { Button } from "@/components/ui/button";
import { SegmentPicker } from "@/components/ui/segment-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SetupChoices } from "./SetupChoices";
import { RoleFields } from "./RoleFields";

function ResumeSetup() {
  const router = useRouter();
  const requested = Number(useSearchParams().get("step"));
  const step = requested === 2 || requested === 3 ? requested : 1;
  const heading = useRef<HTMLHeadingElement>(null);
  const {
    goal,
    setGoal,
    startMode,
    setStartMode,
    experienceLevel,
    setExperienceLevel,
    applyOnboardingDefaults,
  } = useGuestResumeStore();
  const upload = step === 1 && startMode === "upload";

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  function finish(destination: string) {
    applyOnboardingDefaults(goal, experienceLevel);
    router.push(destination);
  }

  function goTo(next: number) {
    if (next === 4) {
      finish("/templates?from=onboarding");
    } else if (next !== step) {
      window.history.pushState(null, "", next === 1 ? "/onboarding" : `?step=${next}`);
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[776px] px-4 pt-5 pb-8 max-[360px]:pt-2 sm:px-6 sm:pt-12">
      <nav
        aria-label="Resume setup"
        className="flex items-center justify-between gap-1 sm:gap-3"
      >
        {ONBOARDING_STEPS.map((label, index) => {
          const n = index + 1;
          return (
            <div
              key={label}
              className={cn("flex items-center gap-1 sm:gap-3", n > 1 && "flex-1")}
            >
              {n > 1 && (
                <span
                  className={cn(
                    "h-px flex-1 max-sm:-translate-y-2.5",
                    n <= step ? "bg-accent-ink" : "bg-hairline"
                  )}
                />
              )}
              <button
                type="button"
                onClick={() => goTo(n)}
                aria-current={step === n ? "step" : undefined}
                className={cn(
                  "flex min-h-11 min-w-11 flex-col items-center gap-1 text-xs font-bold sm:flex-row sm:gap-2 sm:text-sm",
                  step === n ? "text-accent-ink" : "text-ink-muted hover:text-ink"
                )}
              >
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-full text-xs sm:size-8 sm:text-sm",
                    step === n
                      ? "bg-primary text-primary-foreground shadow-e1"
                      : step > n
                        ? "bg-accent-tint text-accent-ink"
                        : "border border-hairline bg-surface"
                  )}
                >
                  {step > n ? <Check size={16} /> : n}
                </span>
                {label}
              </button>
            </div>
          );
        })}
      </nav>
      <h1
        ref={heading}
        tabIndex={-1}
        className="my-6 max-[360px]:my-3 text-center text-[28px] outline-none sm:mt-12 sm:mb-8 sm:text-[40px]"
      >
        {step === 1
          ? "What’s your goal?"
          : step === 2
            ? "How much experience do you have?"
            : "Which role are you targeting?"}
      </h1>
      {step === 1 ? (
        <>
          <SetupChoices choices={GOAL_OPTIONS} value={goal} onChange={setGoal} />
          <h2 className="mt-6 mb-3 max-[360px]:mt-3 text-base sm:mt-8 sm:text-lg">
            How would you like to start?
          </h2>
          <SegmentPicker
            label="Start with"
            value={startMode}
            options={START_MODES}
            onChange={setStartMode}
          />
        </>
      ) : step === 2 ? (
        <SetupChoices
          choices={EXPERIENCE_LEVELS}
          value={experienceLevel}
          onChange={setExperienceLevel}
        />
      ) : (
        <RoleFields />
      )}
      <div className="mt-6 flex items-center justify-between gap-2 border-t border-hairline pt-5 max-[360px]:mt-3 max-[360px]:pt-2 sm:mt-8 sm:pt-6">
        {step === 1 ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="px-1 text-ink-muted">
                <CircleHelp /> Need help?
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              aria-label="About resume setup"
              className="studio max-w-[90vw] rounded-xl border border-hairline bg-surface p-4 shadow-e2"
            >
              Your answers stay in this browser until you save your draft to your account. Your
              goal and experience guide the layout and section order.
            </PopoverContent>
          </Popover>
        ) : (
          <Button variant="outline" onClick={() => goTo(step - 1)}>
            <ArrowLeft /> Back
          </Button>
        )}
        <Button
          size="lg"
          className="px-3 sm:min-w-44"
          onClick={() => (upload ? finish("/ats-checker") : goTo(step + 1))}
        >
          {upload ? "Resume check" : step === 3 ? "Pick template" : "Continue"} <ArrowRight />
        </Button>
      </div>
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <div className="studio min-h-dvh bg-canvas">
      <TaskHeader>
        <Button asChild variant="ghost" className="px-1 sm:px-3">
          <Link href="/dashboard">My resumes</Link>
        </Button>
      </TaskHeader>
      <Suspense
        fallback={
          <p role="status" className="py-12 text-center">
            Loading setup…
          </p>
        }
      >
        <ResumeSetup />
      </Suspense>
    </div>
  );
}
