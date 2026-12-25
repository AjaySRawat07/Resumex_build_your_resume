import Link from "next/link";

export function ResumixLogoMark() {
  return (
    <svg fill="none" viewBox="0 0 32 35" className="w-7 sm:w-[31px]" aria-hidden>
      <path fill="#234ced" d="M16 0 31 8.6V26L16 35 1 26V8.6Z" />
      <path className="fill-ink" d="M16 18 1 9V26L16 35Z" />
      <path fill="#518aff" d="m16 1 14 8-14 8L2 9Z" />
      <path d="m1 8.5 15 8.8 15-8.8M16 17v18" stroke="var(--surface)" strokeWidth="2.3" />
      <path d="M16 0v9L1 17.7V8.5z" fill="var(--highlight)" />
    </svg>
  );
}

export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="fixed top-3 left-3 z-[60] -translate-y-20 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-e2 focus:translate-y-0 print:hidden"
    >
      Skip to main content
    </a>
  );
}

export function Brand() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-md text-[22px] font-bold tracking-[-0.055em] sm:text-[25px]"
    >
      <ResumixLogoMark /> Resumix
    </Link>
  );
}
