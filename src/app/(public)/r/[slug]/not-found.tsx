import Link from "next/link";
import { FileLock2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";

export default function PublicResumeNotFound() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto flex max-w-lg flex-col items-center justify-center px-6 py-24 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-hairline bg-surface text-accent-ink shadow-e1">
          <FileLock2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-ink">
          This resume link is private or unavailable
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          The owner may have disabled public sharing or changed their share URL.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="default">
            <Link href="/onboarding">Build your own resume</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Back Home</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
