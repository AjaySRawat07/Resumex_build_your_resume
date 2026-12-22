"use client";

import { ResourceDialog } from "./ResourceDialog";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { usePublicSession } from "./PublicSession";
import { ResumixLogoMark } from "@/components/layout/Brand";
const formats = ["ATS Simple", "Tech & FAANG", "Student", "Photo CV", "Executive"];

export function Footer() {
  const {
    session: { authenticated },
  } = usePublicSession();
  const productLinks = [
    { label: "Resume check", href: "/ats-checker" },
    { label: "Templates", href: authenticated ? "/templates" : "/#templates" },
    { label: "How it works", href: "/#how-it-works" },
    ...(authenticated
      ? [
          { label: "My resumes", href: "/dashboard" },
          { label: "Pricing", href: "/pricing" },
        ]
      : []),
  ];

  return (
    <footer className="border-t border-hairline bg-canvas text-ink">
      <div className="mx-auto w-[92%] max-w-[1216px] py-12 lg:py-14">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          <div className="col-span-2 space-y-3 sm:col-span-1">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2.5">
              <ResumixLogoMark />
              <span className="text-xl font-bold tracking-tight text-ink">Resumix</span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
              Check, tailor and export your resume.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Product</h2>
            <ul className="text-sm lg:space-y-2.5">
              {productLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-11 items-center text-ink-muted transition-colors lg:min-h-6 hover:text-accent-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Popular formats</h2>
            <ul className="text-sm lg:space-y-2.5">
              {formats.map((category) => (
                <li key={category}>
                  <Link
                    href={
                      authenticated
                        ? `/templates?category=${encodeURIComponent(category)}`
                        : `/?category=${encodeURIComponent(category)}#templates`
                    }
                    className="inline-flex min-h-11 items-center text-ink-muted transition-colors lg:min-h-6 hover:text-accent-ink"
                  >
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Resources</h2>
            <ul className="text-sm lg:space-y-2.5">
              {(["privacy", "terms", "contact"] as const).map((name) => (
                <li key={name}>
                  <ResourceDialog name={name} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-hairline pt-6 text-xs text-ink-muted sm:flex-row">
          <p>© 2026 Resumix.</p>
          <a
            href="https://github.com/AjaySRawat07"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline"
          >
            Ajay Singh Rawat
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
