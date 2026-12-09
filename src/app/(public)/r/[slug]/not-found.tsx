import Link from "next/link";
import { FileLock2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { ShimmerButton } from "@/components/motion/ShimmerButton";

export default function PublicResumeNotFound() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0F172A] dark:bg-background dark:text-foreground">
      <Navbar />
      <main className="mx-auto flex max-w-lg flex-col items-center justify-center px-6 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200 bg-white text-[#4F46E5] shadow-sm dark:border-zinc-800 dark:bg-card">
          <FileLock2 className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
          This resume link is private or unavailable
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-slate-400">
          The owner may have disabled public sharing or changed their share URL.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <ShimmerButton href="/onboarding" size="md">
            Build Your Own Resume
          </ShimmerButton>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-xl border border-zinc-200 bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-zinc-50 dark:border-zinc-700 dark:bg-card dark:text-slate-100"
          >
            Back Home
          </Link>
        </div>
      </main>
    </div>
  );
}
