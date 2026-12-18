import type { Metadata } from "next";
import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { shouldMountClerkProvider } from "@/lib/clerk-config";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create a free Resumix account to store master resumes, generate tailored job variants, and run Gemini AI optimization.",
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  const clerkActive = shouldMountClerkProvider();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-ink">
      <div className="mb-8 flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Resumix
        </Link>
        <Link href="/" className="inline-flex items-center gap-2">
          <ResumixLogoMark />
          <span className="font-display text-lg font-semibold tracking-tight text-ink">
            Resumix
          </span>
        </Link>
      </div>

      {clerkActive ? (
        <SignUp
          path="/sign-up"
          routing="path"
          signInUrl="/login"
          fallbackRedirectUrl="/dashboard"
        />
      ) : (
        <Card elevation="2" className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h1 className="font-display text-2xl font-semibold text-ink">
              Create your Resumix account
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Add{" "}
              <code className="rounded-[var(--radius-xs)] bg-surface-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
                NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
              </code>{" "}
              and{" "}
              <code className="rounded-[var(--radius-xs)] bg-surface-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
                CLERK_SECRET_KEY
              </code>{" "}
              in <code className="font-mono text-xs text-ink">.env.local</code>{" "}
              to enable registration.
            </p>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
