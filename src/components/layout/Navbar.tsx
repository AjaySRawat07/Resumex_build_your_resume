"use client";

import { usePublicSession } from "./PublicSession";
import { loginPath } from "@/lib/access";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { CheckGuide } from "@/components/checker/CheckGuide";
import { ArrowUpRight, LayoutDashboard, Menu } from "lucide-react";
import { cn } from "cn";
import { publicNavLinks } from "@/config/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetClose,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useClerkMounted } from "@/components/providers/AppProviders";

import { Brand, ResumixLogoMark } from "./Brand";

function AccountLinks() {
  const { session } = usePublicSession();
  const clerk = useClerkMounted();
  const pathname = usePathname();

  if (pathname === "/dashboard") return clerk ? <UserButton /> : null;
  if (session.authenticated) {
    return (
      <>
        <Button asChild variant="outline">
          <Link href="/dashboard">
            <LayoutDashboard /> My resumes
          </Link>
        </Button>
        {clerk && <UserButton />}
      </>
    );
  }

  const label = (
    <>
      Sign in <ArrowUpRight />
    </>
  );
  return clerk ? (
    <SignInButton mode="modal">
      <Button variant="outline">{label}</Button>
    </SignInButton>
  ) : (
    <Button asChild variant="outline">
      <Link href={loginPath(pathname)} prefetch={false}>
        {label}
      </Link>
    </Button>
  );
}

function Navigation({ mobile = false }) {
  const pathname = usePathname();
  const { session } = usePublicSession();
  const workspace = pathname === "/dashboard";
  const links = publicNavLinks(workspace || session.authenticated);
  if (workspace) {
    links.unshift({ href: "/dashboard", label: "My resumes" });
  }
  const checker = pathname === "/ats-checker";
  if (!workspace && !checker) links.push({ href: "/#how-it-works", label: "How it works" });

  return (
    <nav
      aria-label="Primary"
      className={mobile ? "flex flex-col" : "hidden items-center gap-9 lg:flex"}
    >
      {links.map(({ href, label }) => {
        const link = (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center text-sm font-bold transition-colors hover:text-accent-ink",
              pathname === href && "text-accent-ink underline decoration-2 underline-offset-8"
            )}
          >
            {label}
          </Link>
        );
        return mobile ? (
          <SheetClose key={href} asChild>
            {link}
          </SheetClose>
        ) : (
          link
        );
      })}
      {checker && <CheckGuide />}
    </nav>
  );
}

export function Navbar({ controls }: { controls?: React.ReactNode } = {}) {
  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-surface">
      <div className="mx-auto flex h-16 w-[92%] max-w-[1216px] items-center justify-between sm:h-[76px] lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Brand />
        <Navigation />
        <div className="flex items-center gap-1 justify-self-end sm:gap-3">
          <ThemeToggle />
          {controls}
          <div className="hidden items-center gap-3 sm:flex">
            <AccountLinks />
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button
                className="lg:hidden"
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="studio overflow-y-auto">
              <SheetHeader className="border-b border-hairline pb-4">
                <SheetTitle className="flex items-center gap-2">
                  <ResumixLogoMark /> Resumix
                </SheetTitle>
              </SheetHeader>
              <div className="px-5">
                <Navigation mobile />
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
                  <AccountLinks />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
