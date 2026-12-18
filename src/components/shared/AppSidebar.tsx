"use client";

import { SocialReview } from "@/components/shared/SocialReview";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Show, UserButton } from "@clerk/nextjs";
import {
  FileText,
  LayoutGrid,
  LayoutTemplate,
  Mail,
  ScanSearch,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  DASHBOARD_SIDEBAR_ITEMS,
  type SidebarIconKey,
} from "@/config/navigation";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useClerkMounted } from "@/components/providers/AppProviders";

const ICON_MAP: Record<SidebarIconKey, typeof LayoutGrid> = {
  dashboard: LayoutGrid,
  templates: LayoutTemplate,
  ats: ScanSearch,
  "cover-letters": Mail,
  editor: FileText,
  settings: Settings,
};

export function AppSidebar() {
  const pathname = usePathname();
  const clerkMounted = useClerkMounted();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-hairline bg-sidebar md:flex">
      <div className="flex h-16 items-center border-b border-hairline px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <ResumixLogoMark />
          <span className="font-display text-lg font-semibold tracking-tight text-ink">
            Resumix
          </span>
        </Link>
      </div>

      <nav aria-label="Workspace" className="flex-1 space-y-1 px-3 py-4">
        {DASHBOARD_SIDEBAR_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.icon];
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname?.startsWith(item.href.split("/").slice(0, 2).join("/"));

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent-tint font-semibold text-accent-ink"
                  : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1.5 right-0 top-1.5 w-0.5 rounded-l-full bg-accent-ink"
                />
              )}
              <Icon
                className={cn(
                  "h-4 w-4",
                  isActive ? "text-accent-ink" : "text-ink-muted"
                )}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <SocialReview navigation />
      </nav>

      <div className="space-y-2 border-t border-hairline p-3">
        <button
          type="button"
          onClick={() =>
            toast.info("Workspace settings", {
              description: "Theme and profile controls are shown below.",
            })
          }
          className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          <span>Settings</span>
        </button>

        <div className="flex items-center justify-between rounded-md border border-hairline bg-surface px-3 py-2 shadow-e0">
          <ThemeToggle />
          {clerkMounted && (
            <Show when="signed-in">
              <UserButton />
            </Show>
          )}
        </div>
      </div>
    </aside>
  );
}
