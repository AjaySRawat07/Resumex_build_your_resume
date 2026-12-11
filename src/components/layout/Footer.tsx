"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Mail, ShieldCheck } from "lucide-react";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type LegalDialogType = "privacy" | "terms" | "contact" | null;

const POPULAR_FORMAT_LINKS = [
  { label: "ATS classic resumes", href: "/templates?category=ATS+Simple" },
  { label: "Tech & FAANG resumes", href: "/templates?category=Tech+%26+FAANG" },
  { label: "Student & fresher CVs", href: "/templates?category=Student" },
  { label: "Modern photo CVs", href: "/templates?category=Photo+CV" },
  { label: "Executive resumes", href: "/templates?category=Executive" },
];

const PRODUCT_LINKS = [
  { label: "Resume builder", href: "/onboarding" },
  { label: "20 templates", href: "/templates" },
  { label: "Free AI ATS checker", href: "/ats-checker" },
  { label: "Resume hub", href: "/dashboard" },
];

export function Footer() {
  const [legalDialog, setLegalDialog] = useState<LegalDialogType>(null);

  return (
    <footer className="border-t border-hairline bg-canvas text-ink">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <ResumixLogoMark />
              <span className="font-display text-xl font-semibold tracking-tight text-ink">
                Resumix
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
              Build ATS-ready resumes tailored to every job with Gemini AI and
              selectable vector PDF export.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Product</h2>
            <ul className="space-y-2.5 text-sm">
              {PRODUCT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-ink-muted transition-colors hover:text-accent-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Popular formats</h2>
            <ul className="space-y-2.5 text-sm">
              {POPULAR_FORMAT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-ink-muted transition-colors hover:text-accent-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Resources</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/architecture"
                  className="text-ink-muted transition-colors hover:text-accent-ink"
                >
                  Architecture &amp; benchmarks
                </Link>
              </li>
              <li>
                <Link
                  href="/ats-checker"
                  className="text-ink-muted transition-colors hover:text-accent-ink"
                >
                  How ATS scoring works
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDialog("privacy")}
                  className="cursor-pointer text-ink-muted transition-colors hover:text-accent-ink"
                >
                  Privacy policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDialog("terms")}
                  className="cursor-pointer text-ink-muted transition-colors hover:text-accent-ink"
                >
                  Terms of service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDialog("contact")}
                  className="cursor-pointer text-ink-muted transition-colors hover:text-accent-ink"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-hairline pt-6 text-xs text-ink-muted sm:flex-row">
          <p>© 2026 Resumix.</p>
          <p className="flex flex-wrap items-center justify-center gap-2">
            <span>Built by Ajay Singh Rawat</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/AjaySRawat07"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline"
            >
              GitHub
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://linkedin.com/in/engineer-ajay"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline"
            >
              LinkedIn
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/AjaySRawat07/Resumex_build_your_resume"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline"
            >
              Source repo
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </p>
        </div>
      </div>

      <Dialog
        open={Boolean(legalDialog)}
        onOpenChange={(open) => {
          if (!open) setLegalDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {legalDialog === "contact" ? (
                <Mail className="h-4 w-4 text-accent-ink" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-signal" aria-hidden="true" />
              )}
              {legalDialog === "privacy"
                ? "Privacy policy"
                : legalDialog === "terms"
                  ? "Terms of service"
                  : "Contact"}
            </DialogTitle>
            <DialogDescription className="pt-1">
              {legalDialog === "privacy" ? (
                "Guest drafts stay locally in your browser via localStorage until you sign in to sync with Clerk and Supabase. Uploaded PDFs are validated and parsed server-side with per-user isolation."
              ) : legalDialog === "terms" ? (
                "You keep full ownership of every resume, tailored variant, cover letter, and PDF you create with Resumix. AI requests are rate-limited to protect quota fairness."
              ) : (
                <span>
                  Questions or feedback about Resumix? Connect with Ajay Singh
                  Rawat on{" "}
                  <a
                    href="https://github.com/AjaySRawat07"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent-ink underline"
                  >
                    GitHub
                  </a>{" "}
                  or{" "}
                  <a
                    href="https://linkedin.com/in/engineer-ajay"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent-ink underline"
                  >
                    LinkedIn
                  </a>
                  .
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </footer>
  );
}
