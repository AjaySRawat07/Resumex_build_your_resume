import Link from "next/link";
import type { ReactNode } from "react";
import { ClerkFailed, ClerkLoaded, ClerkLoading } from "@clerk/nextjs";
import { ArrowLeft, Check, Clock3, LockKeyhole, Plus } from "lucide-react";
import { shouldMountClerkProvider } from "@/lib/clerk-config";
import { TaskHeader } from "@/components/layout/TaskHeader";
import { TaskState } from "@/components/shared/TaskState";
import { Waves } from "@/components/shared/Waves";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RetrySignIn } from "./RetrySignIn";

interface Props {
  children: ReactNode;
  expired?: boolean;
  signup?: boolean;
}

export function AuthScreen({ children, expired, signup = false }: Props) {
  if (!shouldMountClerkProvider()) {
    return (
      <TaskState
        icon={LockKeyhole}
        title={signup ? "Sign-up is unavailable" : "Sign-in is unavailable"}
        message="You can still check a resume without signing in."
      >
        <Button asChild>
          <Link href="/ats-checker">Check my resume</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
      </TaskState>
    );
  }

  return (
    <div className="studio flex min-h-dvh flex-col bg-canvas">
      <TaskHeader>
        <Button variant="ghost" asChild>
          <Link href="/">
            <ArrowLeft /> Home
          </Link>
        </Button>
      </TaskHeader>
      <main id="main-content" tabIndex={-1} className="relative isolate grid flex-1 items-center lg:grid-cols-[45%_55%]">
        <div className="absolute inset-x-0 top-0 -z-10 h-52 overflow-hidden bg-[#234ced] lg:relative lg:flex lg:h-full lg:flex-col lg:items-center lg:justify-center lg:px-10 lg:py-16">
          <div className="absolute inset-x-0 bottom-0 -z-10 h-full lg:h-2/3">
            <Waves />
          </div>
          <h1 className="max-lg:sr-only lg:max-w-[9em] lg:text-center lg:text-[clamp(42px,4vw,64px)] lg:leading-[1.08]! lg:text-balance lg:text-white">
            {signup ? "Build a resume" : "Every resume."}{" "}
            <span className="text-[var(--highlight)]">
              {signup ? "for every role." : "One workspace."}
            </span>
          </h1>
          <ResumeArtwork signup={signup} />
        </div>
        <div className="mx-auto grid w-full min-w-0 max-w-[448px] justify-items-center gap-4 px-3 py-8 sm:px-6 sm:py-12">
          {expired && (
            <p
              role="status"
              className="flex w-full items-center gap-3 rounded-2xl border border-hairline bg-surface px-4 py-3 text-sm font-semibold shadow-e1"
            >
              <Clock3 size={20} className="shrink-0 text-accent-ink" aria-hidden />
              Session expired. Sign in to continue.
            </p>
          )}
          <ClerkLoading>
            <AuthSkeleton signup={signup} />
          </ClerkLoading>
          <ClerkFailed>
            <RetrySignIn />
          </ClerkFailed>
          <ClerkLoaded>{children}</ClerkLoaded>
        </div>
      </main>
    </div>
  );
}

// Clerk loads its SDK and mounts the interactive form in separate steps.
export function AuthSkeleton({ signup = false }: { signup?: boolean }) {
  return (
    <div
      role="status"
      className="grid w-full gap-5 rounded-3xl border border-hairline bg-surface p-6 shadow-e2 sm:p-8"
    >
      <span className="sr-only">
        {signup ? "Loading sign-up…" : "Loading sign-in…"}
      </span>
      <Skeleton className="mx-auto h-7 w-2/3" />
      <Skeleton className="h-12" />
      <Skeleton className="mt-4 h-4 w-24" />
      <Skeleton className="h-12" />
      <Skeleton className="h-12 bg-accent-tint" />
    </div>
  );
}

function ResumeArtwork({ signup }: { signup: boolean }) {
  const Icon = signup ? Plus : Check;
  return (
    <div
      aria-hidden
      className="relative mt-16 hidden w-52 -rotate-6 rounded-2xl bg-white p-6 shadow-[0_24px_50px_#07197755] before:absolute before:inset-0 before:-z-10 before:translate-x-5 before:rotate-[14deg] before:rounded-2xl before:border before:border-white/60 before:bg-white/30 lg:block"
    >
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-full bg-[#234ced]" />
        <div className="grid flex-1 gap-2">
          <div className="h-2.5 rounded-full bg-[#11234a]" />
          <div className="h-1.5 w-2/3 rounded-full bg-[#8194bf]" />
        </div>
      </div>
      {[1, 2].map((i) => (
        <div key={i} className="mt-6 grid gap-2">
          <div className="h-2 w-1/2 rounded-full bg-[#234ced]" />
          <div className="h-1.5 rounded-full bg-[#d6e1f5]" />
          <div className="h-1.5 w-5/6 rounded-full bg-[#d6e1f5]" />
        </div>
      ))}
      <span className="absolute -right-7 -bottom-3 grid size-[72px] rotate-6 place-items-center rounded-full bg-[var(--highlight)] text-[var(--navy)] shadow-e3">
        <Icon size={38} strokeWidth={3} />
      </span>
    </div>
  );
}
