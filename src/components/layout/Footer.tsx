"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ShieldCheck } from "lucide-react";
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
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
              </span>
              All systems operational
            </div>
          </div>

          {/* Column 2: Product */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Product
            </h3>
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
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Popular Formats
            </h3>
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
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Resources
            </h3>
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

        {/* Bottom Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-200/80 pt-6 text-xs text-slate-500 sm:flex-row dark:border-zinc-800/80 dark:text-zinc-400">
          <p>© 2026 Resumix. Built to help you get hired.</p>
          <p>Warm Paper light mode &amp; Midnight dark mode supported.</p>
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
                  : "Contact Resumix"}
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
              {legalDialog === "privacy"
                ? "Guest drafts stay locally in your browser via localStorage until you opt in to sync with Clerk + Supabase. Uploaded PDFs are processed strictly server-side with user-isolated storage."
                : legalDialog === "terms"
                  ? "You retain 100% ownership of your resumes, edits, and exported PDFs created with Resumix. AI features are rate-limited cleanly to prevent abuse."
                  : "Have feedback on templates or ATS scoring? Reach our product engineering team at support@resumix.app."}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </footer>
  );
}
