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
  { label: "ATS Classic Resumes", href: "/templates?category=ATS+Simple" },
  { label: "Tech & FAANG Resumes", href: "/templates?category=Tech+%26+FAANG" },
  { label: "Student & Fresher CVs", href: "/templates?category=Student" },
  { label: "Modern Photo CVs", href: "/templates?category=Photo+CV" },
  { label: "Executive Resumes", href: "/templates?category=Executive" },
];

const PRODUCT_LINKS = [
  { label: "Resume Builder", href: "/onboarding" },
  { label: "20+ Templates", href: "/templates" },
  { label: "Free AI ATS Checker", href: "/ats-checker" },
  { label: "Resume Hub", href: "/dashboard" },
];

export function Footer() {
  const [legalDialog, setLegalDialog] = useState<LegalDialogType>(null);

  return (
    <footer className="border-t border-zinc-200/80 bg-[#FAF9F6] text-[#0F172A] dark:border-zinc-800/80 dark:bg-[#09090B] dark:text-zinc-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <div className="space-y-3.5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <ResumixLogoMark />
              <span className="text-[19px] font-extrabold tracking-[-0.03em]">
                Resumix
              </span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-[#475569] dark:text-zinc-400">
              Build ATS-ready resumes tailored to every job with Gemini AI.
            </p>
          </div>

          {/* Column 2: Product */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Product
            </h2>
            <ul className="space-y-2.5 text-sm">
              {PRODUCT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[#475569] transition-colors hover:text-[#4F46E5] dark:text-zinc-300 dark:hover:text-indigo-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Popular Formats */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Popular Formats
            </h2>
            <ul className="space-y-2.5 text-sm">
              {POPULAR_FORMAT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[#475569] transition-colors hover:text-[#4F46E5] dark:text-zinc-300 dark:hover:text-indigo-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Resources */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Resources
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/ats-checker"
                  className="text-[#475569] transition-colors hover:text-[#4F46E5] dark:text-zinc-300 dark:hover:text-indigo-400"
                >
                  How ATS Scoring Works
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDialog("privacy")}
                  className="cursor-pointer text-[#475569] transition-colors hover:text-[#4F46E5] dark:text-zinc-300 dark:hover:text-indigo-400"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDialog("terms")}
                  className="cursor-pointer text-[#475569] transition-colors hover:text-[#4F46E5] dark:text-zinc-300 dark:hover:text-indigo-400"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDialog("contact")}
                  className="cursor-pointer text-[#475569] transition-colors hover:text-[#4F46E5] dark:text-zinc-300 dark:hover:text-indigo-400"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar with Author Attribution */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-200/80 pt-6 text-xs text-slate-600 sm:flex-row dark:border-zinc-800/80 dark:text-zinc-400">
          <p>© 2026 Resumix.</p>
          <p className="flex flex-wrap items-center justify-center gap-2">
            <span>Built by Ajay Singh Rawat</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/AjaySRawat07"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#0F172A] underline-offset-4 hover:text-[#4F46E5] hover:underline dark:text-zinc-200 dark:hover:text-indigo-400"
            >
              GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://linkedin.com/in/engineer-ajay"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#0F172A] underline-offset-4 hover:text-[#4F46E5] hover:underline dark:text-zinc-200 dark:hover:text-indigo-400"
            >
              LinkedIn
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>
        </div>
      </div>

      {/* Resource / Info Dialog */}
      <Dialog
        open={Boolean(legalDialog)}
        onOpenChange={(open) => {
          if (!open) setLegalDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              {legalDialog === "contact" ? (
                <Mail className="h-4 w-4 text-[#4F46E5]" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              )}
              {legalDialog === "privacy"
                ? "Privacy Policy"
                : legalDialog === "terms"
                  ? "Terms of Service"
                  : "Contact"}
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
              {legalDialog === "privacy" ? (
                "Guest drafts stay locally in your browser via localStorage until you opt in to sync with Clerk + Supabase. Uploaded PDFs are processed strictly server-side with user-isolated storage."
              ) : legalDialog === "terms" ? (
                "You retain 100% ownership of your resumes, edits, and exported PDFs created with Resumix. AI actions are rate-limited to protect quota fairness."
              ) : (
                <span>
                  Questions or feedback about Resumix? Connect with Ajay Singh
                  Rawat on{" "}
                  <a
                    href="https://github.com/AjaySRawat07"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#4F46E5] underline"
                  >
                    GitHub
                  </a>{" "}
                  or{" "}
                  <a
                    href="https://linkedin.com/in/engineer-ajay"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#4F46E5] underline"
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
