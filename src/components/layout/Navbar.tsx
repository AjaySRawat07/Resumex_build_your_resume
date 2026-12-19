"use client";

import { SocialReview } from "@/components/shared/SocialReview";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import { LayoutDashboard, Menu } from "lucide-react";
import { cn } from "cn";
import { PUBLIC_NAV_LINKS } from "@/config/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useClerkMounted } from "@/components/providers/AppProviders";

export function ResumixLogoMark() {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className="h-7 w-7 text-ink"
      aria-hidden="true"
    >
      <path
        d="M14 2.75 23.75 8.35v11.3L14 25.25 4.25 19.65V8.35L14 2.75Z"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="M14 2.75V14m0 0 9.5-5.5M14 14l-9.5-5.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 14v11.25"
        stroke="var(--accent-ink)"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const clerkMounted = useClerkMounted();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-hairline/80 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-md px-1 py-1 transition-opacity hover:opacity-85"
        >
          <ResumixLogoMark />
          <span className="font-display text-xl font-semibold tracking-tight text-ink">
            Resumix
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex">
            {PUBLIC_NAV_LINKS.map((item) => {
              const isActive = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative py-1 text-sm transition-colors",
                    isActive
                      ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:bg-accent-ink"
                      : "font-medium text-ink-muted hover:text-ink"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <SocialReview navigation />
          </nav>

          <div className="hidden items-center gap-2.5 sm:flex">
            {clerkMounted ? (
              <>
                <Show when="signed-out">
                  <SignInButton mode="modal">
                    <Button variant="outline" size="sm">
                      Sign in
                    </Button>
                  </SignInButton>
                </Show>

                <Show when="signed-in">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/dashboard">
                      <LayoutDashboard className="h-3.5 w-3.5 text-accent-ink" />
                      Dashboard
                    </Link>
                  </Button>
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox:
                          "h-8 w-8 rounded-md ring-1 ring-hairline",
                      },
                    }}
                  />
                </Show>
              </>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href="/login" prefetch={false}>Sign in</Link>
              </Button>
            )}

            <ThemeToggle />
          </div>

          {/* Mobile Menu */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="sm:hidden">
              <ThemeToggle />
            </div>
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 bg-canvas">
                <SheetHeader className="border-b border-hairline pb-4 text-left">
                  <SheetTitle className="flex items-center gap-2.5">
                    <ResumixLogoMark />
                    <span className="font-display text-lg font-semibold">
                      Resumix
                    </span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-1.5 px-5 py-2">
                  <SocialReview navigation />
                  {PUBLIC_NAV_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                        pathname?.startsWith(item.href)
                          ? "bg-accent-tint font-semibold text-accent-ink"
                          : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                      )}
                    >
                      {item.label}
                    </Link>
                  ))}
                  <Link
                    href="/dashboard"
                    className="rounded-md px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  >
                    Dashboard
                  </Link>

                  <div className="my-3 h-px bg-hairline" />

                  {clerkMounted ? (
                    <>
                      <Show when="signed-out">
                        <SignInButton mode="modal">
                          <Button variant="outline" className="w-full justify-center">
                            Sign in
                          </Button>
                        </SignInButton>
                      </Show>
                      <Show when="signed-in">
                        <Button
                          asChild
                          variant="outline"
                          className="w-full justify-start"
                        >
                          <Link href="/dashboard">
                            <LayoutDashboard className="h-4 w-4 text-accent-ink" />
                            Dashboard
                          </Link>
                        </Button>
                        <div className="mt-2 flex items-center justify-between rounded-md border border-hairline bg-surface px-3 py-2">
                          <span className="text-xs font-medium text-ink-muted">
                            Account
                          </span>
                          <UserButton />
                        </div>
                      </Show>
                    </>
                  ) : (
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/login" prefetch={false}>Sign in</Link>
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
