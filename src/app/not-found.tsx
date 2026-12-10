import Link from "next/link";
import { FileQuestion, Home, LayoutDashboard } from "lucide-react";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function GlobalNotFound() {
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
        <Badge variant="accent" className="font-mono">
          <FileQuestion className="h-3.5 w-3.5" aria-hidden="true" />
          404 · Page not found
        </Badge>

        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          The page you&apos;re looking for may have moved or the link may have a
          typo. Head back to your resume hub or start fresh from home.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="default">
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Go to dashboard
            </Link>
          </Button>

          <Button asChild variant="outline">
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
