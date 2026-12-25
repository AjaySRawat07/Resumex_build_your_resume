import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  ArrowLeft,
  Bot,
  Check,
  Cloud,
  Command,
  Loader2,
  Moon,
  Redo2,
  RefreshCw,
  Sun,
  Undo2,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { ResumixLogoMark, SkipLink } from "@/components/layout/Brand";
import { Button } from "@/components/ui/button";
import { ActionMenu, MenuAction } from "@/components/ui/action-menu";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import type { ResumeSnapshot } from "@/lib/tailoring";
import type { SaveStatus } from "./types";

interface HeaderProps {
  draft: ResumeSnapshot;
  local: boolean;
  status: SaveStatus;
  error: string;
  onRename: (title: string) => void;
  onRetry: () => void;
  undo?: () => void;
  redo?: () => void;
  copilot: () => void;
  commands: () => void;
}

export function EditorHeader({
  draft,
  local,
  status,
  error,
  onRename,
  onRetry,
  undo,
  redo,
  copilot,
  commands,
}: HeaderProps) {
  const router = useRouter();
  const clerk = useClerkMounted();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const back = local ? "/templates" : "/dashboard";
  const { data, templateId, accentColor, designConfig } = draft;
  return (
    <header className="border-b border-hairline bg-surface print:hidden">
      <SkipLink />
      <div className="flex h-16 items-center gap-1 px-2 sm:gap-3 sm:px-5 lg:h-[70px] lg:pl-10">
        <Link
          href={back}
          aria-label={local ? "Resumix templates" : "Resumix · My resumes"}
          className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md text-2xl font-bold tracking-[-0.055em]"
        >
          <ArrowLeft size={18} className="lg:hidden" />
          <span className="hidden items-center gap-2 lg:flex">
            <ResumixLogoMark /> Resumix
          </span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-1 lg:ml-4 lg:border-l lg:border-hairline lg:pl-4">
          <input
            aria-label="Document Name"
            type="text"
            value={draft.title}
            maxLength={160}
            onChange={(e) => onRename(e.target.value)}
            className="h-11 min-w-0 max-w-[360px] flex-1 sm:flex-initial sm:[field-sizing:content] rounded-lg px-1 text-base font-bold text-ellipsis hover:bg-surface-subtle focus:bg-surface-subtle sm:px-2"
          />
          <span
            role="status"
            data-testid="autosave-status"
            className="flex shrink-0 items-center gap-1 text-xs text-ink-muted sm:text-sm"
          >
            {status === "error" ? (
              <span className="text-danger">Unsaved</span>
            ) : status === "saving" ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Check size={16} className="text-signal" /> {local ? "Local" : "Saved"}
              </>
            )}
          </span>
        </div>
        <div className="hidden items-center md:flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Undo (Ctrl+Z)"
            disabled={!undo}
            onClick={undo}
          >
            <Undo2 />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Redo (Ctrl+Shift+Z)"
            disabled={!redo}
            onClick={redo}
          >
            <Redo2 />
          </Button>
          <Button variant="outline" className="ml-2" onClick={copilot}>
            <Bot /> Copilot
          </Button>
        </div>
        {local && (
          <Button
            variant="outline"
            className="hidden xl:inline-flex"
            onClick={() => router.push("/auth-sync")}
          >
            <Cloud /> Save to cloud
          </Button>
        )}
        <DownloadPdfButton
          data={data}
          templateId={templateId}
          accentColor={accentColor}
          designConfig={designConfig}
          compact
          variant="shimmer"
          size="default"
          className="max-sm:gap-1 max-sm:px-2"
        />
        <ActionMenu label="Editor options">
          <MenuAction icon={Undo2} disabled={!undo} onSelect={undo ?? (() => {})}>
            Undo
          </MenuAction>
          <MenuAction icon={Redo2} disabled={!redo} onSelect={redo ?? (() => {})}>
            Redo
          </MenuAction>
          <MenuAction icon={Bot} onSelect={copilot}>
            Copilot
          </MenuAction>
          <MenuAction icon={Command} onSelect={commands}>
            Commands · Ctrl K
          </MenuAction>
          {local && (
            <MenuAction icon={Cloud} onSelect={() => router.push("/auth-sync")}>
              Save to cloud
            </MenuAction>
          )}
          <MenuAction
            icon={dark ? Sun : Moon}
            onSelect={() => setTheme(dark ? "light" : "dark")}
          >
            {dark ? "Light mode" : "Dark mode"}
          </MenuAction>
          <MenuAction icon={ArrowLeft} onSelect={() => router.push(back)}>
            {local ? "Templates" : "My resumes"}
          </MenuAction>
        </ActionMenu>
        {clerk && !local && (
          <div className="hidden sm:block">
            <UserButton />
          </div>
        )}
      </div>
      {status === "error" && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 bg-danger-tint px-4 py-1 text-sm text-danger"
        >
          {error || "Save failed. Check your connection or browser storage."}
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw /> Retry
          </Button>
        </div>
      )}
    </header>
  );
}
