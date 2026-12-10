"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, Home, LayoutDashboard, RotateCcw } from "lucide-react";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (error?.digest) {
      console.error("Resumix route boundary error:", error.digest);
    }
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <ResumixLogoMark />
          <span className="font-display text-xl font-semibold tracking-tight text-ink">
            Resumix
          </span>
        </Link>
      </header>

      <main className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-hairline bg-surface text-danger shadow-e1">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Something unexpected happened
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          We couldn&apos;t load this screen right now. Your saved work is safe —
          try reloading below or return to your dashboard.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button variant="default" onClick={() => reset()}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>

          <Button asChild variant="outline">
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Go to dashboard
            </Link>
          </Button>

          <Button asChild variant="ghost">
            <Link href="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
