"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Globe,
  GraduationCap,
  Shuffle,
  Upload,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { MOTION_EASE } from "@/lib/motion";
import {
  EXPERIENCE_LEVELS,
  GOAL_OPTIONS,
  ONBOARDING_STEPS,
  START_MODES,
  TARGET_ROLE_SUGGESTIONS,
  type GoalIconKey,
  type StartModeIconKey,
} from "@/config/onboarding";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const GOAL_ICONS: Record<GoalIconKey, typeof Briefcase> = {
  briefcase: Briefcase,
  graduation: GraduationCap,
  shuffle: Shuffle,
  globe: Globe,
};

const START_ICONS: Record<StartModeIconKey, typeof Wand2> = {
  wand: Wand2,
  upload: Upload,
};

export default function OnboardingPage() {
  const router = useRouter();
  const {
    goal,
    startMode,
    experienceLevel,
    targetRole,
    jobDescription,
    setGoal,
    setStartMode,
    setExperienceLevel,
    setTargetRole,
    setJobDescription,
    selectPersonaByRole,
    applyOnboardingDefaults,
  } = useGuestResumeStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [showJdInput, setShowJdInput] = useState(Boolean(jobDescription));

  const goToStep = (next: 1 | 2 | 3) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };

  const finishOnboardingToTemplates = () => {
    applyOnboardingDefaults(goal, experienceLevel);
    router.push("/templates?from=onboarding");
  };

  const handleContinue = () => {
    if (step === 1) {
      if (startMode === "upload") {
        applyOnboardingDefaults(goal, experienceLevel);
        router.push("/ats-checker");
        return;
      }
      goToStep(2);
      return;
    }

    if (step === 2) {
      goToStep(3);
      return;
    }

    finishOnboardingToTemplates();
  };

  const handleBack = () => {
    if (step === 2) goToStep(1);
    if (step === 3) goToStep(2);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Top 4-Step Progress Bar */}
      <header className="sticky top-0 z-20 border-b border-hairline bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <ResumixLogoMark />
            <span className="font-display text-lg font-semibold tracking-tight text-ink">
              Resumix
            </span>
          </Link>

          <nav
            aria-label="Onboarding steps"
            className="hidden flex-1 items-center justify-center md:flex"
          >
            <div className="flex w-full max-w-2xl items-center justify-center gap-2">
              {ONBOARDING_STEPS.map((item, idx) => {
                const isActive = item.step === step;
                const isCompleted = item.step < step;
                return (
                  <Fragment key={item.step}>
                    <button
                      type="button"
                      aria-current={isActive ? "step" : undefined}
                      onClick={() => {
                        if (item.step === 4) {
                          finishOnboardingToTemplates();
                        } else {
                          goToStep(item.step as 1 | 2 | 3);
                        }
                      }}
                      className={cn(
                        "relative min-w-[125px] cursor-pointer border-b-2 pb-2 pt-1 text-center transition-colors",
                        isActive
                          ? "border-accent-ink text-accent-ink"
                          : isCompleted
                            ? "border-accent-ink/40 text-ink"
                            : "border-transparent text-ink-muted hover:text-ink"
                      )}
                    >
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium">
                        {isCompleted && (
                          <Check
                            className="h-3 w-3 text-signal"
                            aria-hidden="true"
                          />
                        )}
                        Step {item.step} of 4
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold">
                        {item.step}. {item.label}
                      </span>
                    </button>
                    {idx < ONBOARDING_STEPS.length - 1 && (
                      <ArrowRight
                        aria-hidden="true"
                        className={cn(
                          "mb-2 h-3.5 w-3.5 shrink-0",
                          item.step < step ? "text-accent-ink" : "text-hairline"
                        )}
                      />
                    )}
                  </Fragment>
                );
              })}
            </div>
          </nav>

          <div className="flex items-center gap-2">
            <Badge variant="accent" className="font-mono md:hidden">
              Step {step}/4
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Centered Funnel */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-10">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={step}
            initial={{ opacity: 0, x: direction * 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * 16 }}
            transition={{ duration: 0.2, ease: MOTION_EASE.editorial }}
          >
            {step === 1 && (
              <div className="space-y-8">
                <div className="text-center">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    What brings you here today?
                  </h1>
                  <p className="mt-2 text-base text-ink-muted">
                    Choose a goal so we order sections and recommend the right
                    layout from the start.
                  </p>
                </div>

                {/* 2x2 Goal Cards */}
                <div className="grid gap-4 sm:grid-cols-2">
                  {GOAL_OPTIONS.map((item) => {
                    const Icon = GOAL_ICONS[item.icon];
                    const isSelected = goal === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setGoal(item.id)}
                        className={cn(
                          "relative flex cursor-pointer items-start gap-3.5 rounded-lg border bg-surface p-5 text-left transition-[border-color,box-shadow,transform] duration-150",
                          isSelected
                            ? "border-2 border-accent-ink shadow-e2"
                            : "border-hairline shadow-e1 hover:-translate-y-0.5 hover:shadow-e2"
                        )}
                      >
                        {isSelected && (
                          <span className="absolute right-3.5 top-3.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent-ink text-white dark:text-canvas">
                            <Check
                              className="h-3 w-3 stroke-[3]"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors",
                            isSelected
                              ? "bg-accent-tint text-accent-ink"
                              : "bg-surface-subtle text-ink"
                          )}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="pr-5">
                          <p className="text-sm font-semibold text-ink">
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Start Method */}
                <div className="space-y-3">
                  <h2 className="text-sm font-semibold text-ink">
                    How would you like to start?
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {START_MODES.map((mode) => {
                      const Icon = START_ICONS[mode.icon];
                      const isSelected = startMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setStartMode(mode.id)}
                          className={cn(
                            "relative flex cursor-pointer items-start gap-3.5 rounded-lg border bg-surface p-4 text-left transition-[border-color,box-shadow,transform] duration-150",
                            isSelected
                              ? "border-2 border-accent-ink shadow-e2"
                              : "border-hairline shadow-e1 hover:-translate-y-0.5 hover:shadow-e2"
                          )}
                        >
                          {isSelected && (
                            <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-accent-ink text-white dark:text-canvas">
                              <Check
                                className="h-3 w-3 stroke-[3]"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                          <span
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
                              isSelected
                                ? "bg-accent-tint text-accent-ink"
                                : "bg-surface-subtle text-ink"
                            )}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="pr-5">
                            <p className="text-sm font-semibold text-ink">
                              {mode.title}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                              {mode.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-8">
                <div className="text-center">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    What is your experience level?
                  </h1>
                  <p className="mt-2 text-base text-ink-muted">
                    Resumix calibrates default section order and recommends
                    templates suited to your career stage.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {EXPERIENCE_LEVELS.map((lvl) => {
                    const isSelected = experienceLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setExperienceLevel(lvl.id)}
                        className={cn(
                          "relative cursor-pointer rounded-lg border bg-surface p-5 text-left transition-[border-color,box-shadow,transform] duration-150",
                          isSelected
                            ? "border-2 border-accent-ink shadow-e2"
                            : "border-hairline shadow-e1 hover:-translate-y-0.5 hover:shadow-e2"
                        )}
                      >
                        {isSelected && (
                          <span className="absolute right-3.5 top-3.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent-ink text-white dark:text-canvas">
                            <Check
                              className="h-3 w-3 stroke-[3]"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                        <p className="pr-6 text-base font-semibold text-ink">
                          {lvl.title}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                          {lvl.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="mx-auto max-w-xl space-y-6">
                <div className="text-center">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    What role are you targeting?
                  </h1>
                  <p className="mt-2 text-base text-ink-muted">
                    We pre-load a clearly fictional sample draft matching your
                    track so you can customize immediately.
                  </p>
                </div>

                <Card elevation="2">
                  <CardContent className="space-y-4 pt-5">
                    <Input
                      id="target-role-input"
                      label="Target role"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Full-Stack AI Engineer"
                    />

                    <div className="flex flex-wrap gap-2">
                      {TARGET_ROLE_SUGGESTIONS.map((role) => {
                        const isSelected = targetRole === role;
                        return (
                          <button
                            key={role}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => selectPersonaByRole(role)}
                            className={cn(
                              "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                              isSelected
                                ? "border-accent-ink bg-accent-tint font-semibold text-accent-ink"
                                : "border-hairline bg-canvas text-ink-muted hover:border-ink/25 hover:text-ink"
                            )}
                          >
                            {role}
                          </button>
                        );
                      })}
                    </div>

                    <div className="border-t border-hairline pt-3.5">
                      <button
                        type="button"
                        onClick={() => setShowJdInput((v) => !v)}
                        className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-accent-ink hover:underline"
                      >
                        <span>Paste a job description (optional)</span>
                        {showJdInput ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      {showJdInput && (
                        <div className="mt-3">
                          <Textarea
                            id="onboarding-jd-input"
                            label="Target job description"
                            rows={8}
                            showCount
                            maxCount={50_000} maxLength={50_000}
                            className="h-44 max-h-52 sm:h-52"
                            value={jobDescription}
                            onChange={(e) => setJobDescription(e.target.value)}
                            placeholder="Paste requirements here to keep them ready inside the editor..."
                            hint="Saved automatically to your local browser draft."
                          />
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </m.div>
        </AnimatePresence>
      </main>

      {/* Bottom Action Bar */}
      <footer className="sticky bottom-0 z-20 border-t border-hairline bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={() =>
              toast.info("Need help?", {
                description:
                  "Your onboarding answers stay in localStorage.",
              })
            }
            className="cursor-pointer text-xs font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Need help?
          </button>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={handleBack}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
            <Button variant="default" onClick={handleContinue}>
              {step === 1 && startMode === "upload"
                ? "Upload in ATS Checker"
                : step === 3
                  ? "Pick template"
                  : "Continue"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
