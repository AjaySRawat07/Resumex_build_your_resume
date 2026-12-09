"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, Home, LayoutDashboard, RotateCcw } from "lucide-react";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log only high-level digest without exposing secrets in the UI
    if (error?.digest) {
      console.error("Resumix route boundary error:", error.digest);
    }
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#0F172A] dark:bg-[#09090B] dark:text-zinc-100">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <ResumixLogoMark />
          <span className="text-[20px] font-bold tracking-[-0.03em]">
            Resumix
          </span>
        </Link>
      </header>

      <main className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200/90 bg-white text-[#4F46E5] shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <AlertCircle className="h-7 w-7" />
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Something unexpected happened
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-zinc-400">
          We hit a temporary hiccup loading this view. Your saved work is safe —
          retry below or head back to your hub.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <ShimmerButton type="button" onClick={() => reset()} size="md">
            <RotateCcw className="h-4 w-4" />
            Try Again
          </ShimmerButton>

          <Button
            asChild
            variant="outline"
            className="h-10 rounded-xl border-zinc-200 bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Go to Dashboard
            </Link>
          </Button>

          <Button asChild variant="ghost" className="h-10 rounded-xl px-4 text-sm">
            <Link href="/">
              <Home className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
