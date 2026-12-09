import Link from "next/link";
import { FileQuestion, Home, LayoutDashboard } from "lucide-react";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { Button } from "@/components/ui/button";

export default function GlobalNotFound() {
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
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 font-mono text-xs font-bold text-[#4F46E5] dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300">
          <FileQuestion className="h-3.5 w-3.5" />
          404 — PAGE NOT FOUND
        </div>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-zinc-400">
          The page you&apos;re looking for may have moved or the URL may contain
          a typo. Jump back to your Resume Hub or start fresh from home.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <ShimmerButton href="/dashboard" size="md">
            <LayoutDashboard className="h-4 w-4" />
            Go to Dashboard
          </ShimmerButton>

          <Button
            asChild
            variant="outline"
            className="h-10 rounded-xl border-zinc-200 bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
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
