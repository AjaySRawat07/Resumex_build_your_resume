"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BorderBeam } from "@/components/motion/BorderBeam";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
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
    <div className="relative flex min-h-screen flex-col bg-[#FAF9F6] dark:bg-background">
      {/* Subtle vertical architectural column guides matching snapshot */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 mx-auto hidden max-w-3xl grid-cols-4 md:grid"
      >
        <div className="border-x border-zinc-200/45 dark:border-zinc-800/45" />
        <div className="border-r border-zinc-200/45 dark:border-zinc-800/45" />
        <div className="border-r border-zinc-200/45 dark:border-zinc-800/45" />
        <div className="border-r border-zinc-200/45 dark:border-zinc-800/45" />
      </div>

      {/* Top Horizontal 4-Step Progress Bar */}
      <header className="relative z-10 border-b border-zinc-200/80 bg-[#FAF9F6]/90 backdrop-blur-md dark:border-zinc-800 dark:bg-background/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <ResumixLogoMark />
            <span className="text-[19px] font-bold tracking-[-0.03em] text-[#0F172A] dark:text-white">
              Resumix
            </span>
          </Link>

          <div className="hidden flex-1 items-center justify-center md:flex">
            <div className="flex w-full max-w-2xl items-center justify-center gap-2">
              {ONBOARDING_STEPS.map((item, idx) => {
                const isActive = item.step === step;
                const isCompleted = item.step < step;
                return (
                  <Fragment key={item.step}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.step === 4) {
                          finishOnboardingToTemplates();
                        } else {
                          goToStep(item.step as 1 | 2 | 3);
                        }
                      }}
                      className={cn(
                        "relative min-w-[125px] cursor-pointer border-b-2 pb-2.5 pt-1 text-center transition-colors",
                        isActive
                          ? "border-[#4F46E5] text-[#4F46E5]"
                          : isCompleted
                          ? "border-[#4F46E5]/50 text-[#0F172A] dark:text-zinc-200"
                          : "border-transparent text-zinc-400 hover:text-zinc-700 dark:text-zinc-500"
                      )}
                    >
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium">
                        {isCompleted && (
                          <Check className="h-3 w-3 text-[#10B981]" />
                        )}
                        Step {item.step} of 4
                      </span>
                      <span className="mt-0.5 block text-[13px] font-semibold">
                        {item.step}. {item.label}
                      </span>
                      {isActive && (
                        <span className="absolute -bottom-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#4F46E5]" />
                      )}
                    </button>
                    {idx < ONBOARDING_STEPS.length - 1 && (
                      <ArrowRight
                        aria-hidden="true"
                        className={cn(
                          "mb-2 h-3.5 w-3.5 shrink-0",
                          item.step < step
                            ? "text-[#4F46E5]/70"
                            : "text-zinc-300 dark:text-zinc-700"
                        )}
                      />
                    )}
                  </Fragment>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5] md:hidden dark:bg-indigo-950/60 dark:text-indigo-300">
              Step {step}/4
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Centered Funnel Content with Framer Motion AnimatePresence */}
      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-7 sm:px-6 sm:py-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: direction * 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * 20 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 1 && (
              <div className="space-y-7">
                <div className="text-center">
                  <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-[38px] dark:text-white">
                    What brings you here today?
                  </h1>
                  <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">
                    Choose a goal to help us tailor your AI resume builder
                    experience.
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
                        onClick={() => setGoal(item.id)}
                        className={cn(
                          "relative flex cursor-pointer items-start gap-3.5 overflow-hidden rounded-2xl bg-white p-5 text-left transition-all duration-200 dark:bg-card",
                          isSelected
                            ? "border-2 border-[#4F46E5] shadow-[0_14px_34px_-10px_rgba(79,70,229,0.22)]"
                            : "border border-zinc-200/80 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:shadow-card-hover dark:border-zinc-800"
                        )}
                      >
                        {isSelected && (
                          <>
                            <BorderBeam
                              duration={7}
                              colorFrom="#4F46E5"
                              colorTo="#10B981"
                              borderWidth={1.5}
                            />
                            <span className="absolute right-3.5 top-3.5 z-10 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-sm">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          </>
                        )}
                        <span
                          className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                            isSelected
                              ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                              : "bg-[#F4F1EA] text-[#1E293B] dark:bg-zinc-800 dark:text-zinc-300"
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="pr-5">
                          <p className="text-[15px] font-bold text-[#0F172A] dark:text-white">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* How would you like to start? */}
                <div className="space-y-3">
                  <h2 className="text-[14px] font-semibold text-[#1E293B] dark:text-zinc-200">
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
                          onClick={() => setStartMode(mode.id)}
                          className={cn(
                            "relative flex cursor-pointer items-start gap-3.5 overflow-hidden rounded-2xl bg-white p-4 text-left transition-all duration-200 dark:bg-card",
                            isSelected
                              ? "border-2 border-[#4F46E5] shadow-[0_14px_34px_-10px_rgba(79,70,229,0.2)]"
                              : "border border-zinc-200/80 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:shadow-card-hover dark:border-zinc-800"
                          )}
                        >
                          {isSelected && (
                            <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#4F46E5] text-white">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          )}
                          <span
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                              isSelected
                                ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                                : "bg-[#F4F1EA] text-[#1E293B] dark:bg-zinc-800 dark:text-zinc-300"
                            )}
                          >
                            <Icon className="h-4.5 w-4.5" />
                          </span>
                          <div className="pr-5">
                            <p className="text-[14px] font-bold text-[#0F172A] dark:text-white">
                              {mode.title}
                            </p>
                            <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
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
              <div className="space-y-7">
                <div className="text-center">
                  <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-[38px] dark:text-white">
                    What is your experience level?
                  </h1>
                  <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">
                    Resumix automatically calibrates section ordering and
                    recommended templates for your seniority.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {EXPERIENCE_LEVELS.map((lvl) => {
                    const isSelected = experienceLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setExperienceLevel(lvl.id)}
                        className={cn(
                          "relative cursor-pointer overflow-hidden rounded-2xl bg-white p-5 text-left transition-all duration-200 dark:bg-card",
                          isSelected
                            ? "border-2 border-[#4F46E5] shadow-[0_14px_34px_-10px_rgba(79,70,229,0.22)]"
                            : "border border-zinc-200/80 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:shadow-card-hover dark:border-zinc-800"
                        )}
                      >
                        {isSelected && (
                          <>
                            <BorderBeam
                              duration={7}
                              colorFrom="#4F46E5"
                              colorTo="#10B981"
                              borderWidth={1.5}
                            />
                            <span className="absolute right-3.5 top-3.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#4F46E5] text-white">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          </>
                        )}
                        <p className="pr-6 text-[15.5px] font-bold text-[#0F172A] dark:text-white">
                          {lvl.title}
                        </p>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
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
                  <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-[38px] dark:text-white">
                    What role are you targeting?
                  </h1>
                  <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">
                    We&apos;ll pre-load realistic sample bullets and recommend
                    the best ATS layout.
                  </p>
                </div>

                <div className="space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.09)] dark:border-zinc-800 dark:bg-card">
                  <div className="space-y-2">
                    <label
                      htmlFor="target-role-input"
                      className="block text-xs font-bold uppercase tracking-wider text-zinc-500"
                    >
                      Target Role
                    </label>
                    <Input
                      id="target-role-input"
                      value={targetRole}
                      onChange={(e) => {
                        setTargetRole(e.target.value);
                      }}
                      placeholder="e.g., Software Engineer"
                      className="h-11 rounded-xl border-zinc-200 bg-[#FAF9F6]/60 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </div>

                  {/* Quick-Fill Pills */}
                  <div className="flex flex-wrap gap-2">
                    {TARGET_ROLE_SUGGESTIONS.map((role) => {
                      const isSelected = targetRole === role;
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => selectPersonaByRole(role)}
                          className={cn(
                            "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                            isSelected
                              ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                              : "border-zinc-200 bg-[#FAF9F6] text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          )}
                        >
                          {role}
                        </button>
                      );
                    })}
                  </div>

                  {/* Collapsible Optional Job Description */}
                  <div className="border-t border-zinc-200/80 pt-3 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setShowJdInput((v) => !v)}
                      className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-[#4F46E5] hover:underline"
                    >
                      <span>Paste a Job Description (Optional)</span>
                      {showJdInput ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    {showJdInput && (
                      <div className="mt-3 space-y-1.5">
                        <Textarea
                          rows={4}
                          value={jobDescription}
                          onChange={(e) => setJobDescription(e.target.value)}
                          placeholder="Paste the job posting requirements here to save with your draft..."
                          className="resize-none rounded-xl border-zinc-200 bg-[#FAF9F6]/60 text-xs leading-relaxed dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <p className="text-[11px] text-zinc-500">
                          Saved automatically to your local draft.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Bar */}
      <footer className="relative z-10 border-t border-zinc-200/80 bg-[#FAF9F6]/90 backdrop-blur-md dark:border-zinc-800 dark:bg-background/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={() =>
              toast.info("Need help?", {
                description:
                  "Your onboarding answers are saved locally—no login required.",
              })
            }
            className="cursor-pointer text-xs font-medium text-zinc-500 underline hover:text-[#0F172A] dark:hover:text-white"
          >
            Need help?
          </button>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={handleBack}
              className="h-10 cursor-pointer rounded-xl border-zinc-200/90 bg-white px-4 text-zinc-700 shadow-2xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <ShimmerButton onClick={handleContinue} size="md">
              {step === 1 && startMode === "upload"
                ? "Upload in ATS Checker"
                : step === 3
                ? "Pick Template"
                : "Continue"}
              <ArrowRight className="h-4 w-4" />
            </ShimmerButton>
          </div>
        </div>
      </footer>
    </div>
  );
}
