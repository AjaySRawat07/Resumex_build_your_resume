"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Show,
  SignInButton,
  UserButton,
} from "@clerk/nextjs";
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
      className="h-7 w-7 text-[#0F172A] dark:text-white"
      aria-hidden="true"
    >
      <path
        d="M14 2.75 23.75 8.35v11.3L14 25.25 4.25 19.65V8.35L14 2.75Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M14 2.75V14m0 0 9.5-5.5M14 14l-9.5-5.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 14v11.25"
        stroke="#4F46E5"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const clerkMounted = useClerkMounted();

  return (
    <header className="sticky top-0 z-50 w-full bg-[#FAF9F6]/85 backdrop-blur-md dark:bg-background/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          {/* Left: Crisp Geometric Mark + Resumix Wordmark */}
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ResumixLogoMark />
            <span className="text-[21px] font-bold tracking-[-0.03em] text-[#0F172A] dark:text-white">
              Resumix
            </span>
          </Link>

          {/* Right: Clean Nav Links + Subtle Bordered Sign In + Compact Theme Toggle */}
          <div className="flex items-center gap-8">
            <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
              {PUBLIC_NAV_LINKS.map((item) => {
                const isActive = pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "text-[14px] font-medium transition-colors",
                      isActive
                        ? "font-semibold text-[#0F172A] dark:text-white"
                        : "text-[#1E293B] hover:text-[#4F46E5] dark:text-zinc-300 dark:hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden items-center gap-2.5 sm:flex">
              {clerkMounted ? (
                <>
                  <Show when="signed-out">
                    <SignInButton mode="modal">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 cursor-pointer rounded-lg border-zinc-300/90 bg-[#FAF9F6] px-4 text-[13.5px] font-medium text-[#0F172A] shadow-2xs transition-colors hover:bg-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                      >
                        Sign In
                      </Button>
                    </SignInButton>
                  </Show>

                  <Show when="signed-in">
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-9 rounded-lg border-zinc-300/90 bg-[#FAF9F6] px-3.5 text-[13.5px] font-medium text-[#0F172A] shadow-2xs hover:bg-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      <Link href="/dashboard">
                        <LayoutDashboard className="h-3.5 w-3.5 text-[#4F46E5]" />
                        Dashboard
                      </Link>
                    </Button>
                    <UserButton
                      appearance={{
                        elements: {
                          avatarBox:
                            "h-9 w-9 rounded-lg ring-1 ring-zinc-200 dark:ring-zinc-700",
                        },
                      }}
                    />
                  </Show>
                </>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg border-zinc-300/90 bg-[#FAF9F6] px-4 text-[13.5px] font-medium text-[#0F172A] shadow-2xs hover:bg-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <Link href="/sign-in">Sign In</Link>
                </Button>
              )}

              <ThemeToggle />
            </div>

            {/* Mobile Controls */}
            <div className="flex items-center gap-2 md:hidden">
              <div className="sm:hidden">
                <ThemeToggle />
              </div>
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Open navigation menu"
                    className="h-9 w-9 rounded-lg border-zinc-300/80 bg-white/90 dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-72 bg-background">
                  <SheetHeader className="border-b border-border pb-4 text-left">
                    <SheetTitle className="flex items-center gap-2.5">
                      <ResumixLogoMark />
                      <span className="font-extrabold tracking-tight">Resumix</span>
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 flex flex-col gap-2">
                    {PUBLIC_NAV_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          pathname?.startsWith(item.href)
                            ? "bg-accent text-accent-foreground font-semibold"
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        )}
                      >
                        {item.label}
                      </Link>
                    ))}
                    <Link
                      href="/dashboard"
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      Dashboard
                    </Link>

                    <div className="my-3 h-px bg-border" />

                    {clerkMounted ? (
                      <>
                        <Show when="signed-out">
                          <SignInButton mode="modal">
                            <Button variant="outline" className="w-full justify-center">
                              Sign In
                            </Button>
                          </SignInButton>
                        </Show>
                        <Show when="signed-in">
                          <Button asChild variant="outline" className="w-full justify-start">
                            <Link href="/dashboard">
                              <LayoutDashboard className="h-4 w-4 text-primary" />
                              Dashboard
                            </Link>
                          </Button>
                          <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
                            <span className="text-xs font-medium text-muted-foreground">
                              Account
                            </span>
                            <UserButton />
                          </div>
                        </Show>
                      </>
                    ) : (
                      <Button asChild variant="outline" className="w-full">
                        <Link href="/sign-in">Sign In</Link>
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
