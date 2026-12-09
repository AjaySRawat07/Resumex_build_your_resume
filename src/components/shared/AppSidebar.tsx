"use client";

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
    <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200/80 bg-[#FAF9F6] md:flex dark:border-zinc-800 dark:bg-sidebar">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 px-5 pt-1">
        <Link href="/" className="flex items-center gap-2.5">
          <ResumixLogoMark />
          <span className="text-[18px] font-extrabold tracking-[-0.03em] text-[#0F172A] dark:text-white">
            Resumix <span className="text-[#4F46E5]">AI</span>
          </span>
        </Link>
      </div>

      {/* Config-driven Nav Items */}
      <nav aria-label="Workspace" className="flex-1 space-y-1.5 px-3 py-4">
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
              className={cn(
                "relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-all",
                isActive
                  ? "bg-[#EEF2FF] font-semibold text-[#4F46E5] shadow-2xs dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "text-[#1E293B] hover:bg-[#F0ECE3]/70 hover:text-[#0F172A] dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white"
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-1.5 bottom-1.5 w-1 rounded-l-full bg-[#4F46E5]"
                />
              )}
              <Icon
                className={cn(
                  "h-4 w-4",
                  isActive
                    ? "text-[#4F46E5] dark:text-indigo-300"
                    : "text-slate-500 dark:text-zinc-400"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Settings + Theme + Clerk User */}
      <div className="space-y-2.5 border-t border-zinc-200/80 p-3 dark:border-zinc-800">
        <button
          type="button"
          onClick={() =>
            toast.info("Workspace settings", {
              description: "Theme & profile settings are available below.",
            })
          }
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2 text-[14px] font-medium text-[#1E293B] transition-colors hover:bg-[#F0ECE3]/70 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white"
        >
          <Settings className="h-4 w-4 text-slate-500" />
          <span>Settings</span>
        </button>

        <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-white px-3 py-2 shadow-2xs dark:border-zinc-800 dark:bg-card">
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
