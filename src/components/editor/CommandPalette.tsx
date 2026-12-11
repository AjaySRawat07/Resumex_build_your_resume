"use client";

import { useMemo, useRef, useState } from "react";
import {
  Bot,
  Check,
  Command,
  Download,
  ExternalLink,
  Highlighter,
  LayoutTemplate,
  Loader2,
  Minimize2,
  Redo2,
  Search,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { cn } from "cn";
import { TEMPLATE_REGISTRY } from "@/components/templates/registry";
import type { EditorTabMode } from "@/components/editor/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface PaletteCommandItem {
  id: string;
  group: "Actions" | "Jump to section" | "Switch template";
  label: string;
  keywords: string;
  shortcut?: string;
  disabled?: boolean;
  isCurrent?: boolean;
  icon:
    | "action"
    | "section"
    | "template"
    | "export"
    | "ats"
    | "copilot"
    | "fit"
    | "dashboard"
    | "keywords"
    | "undo"
    | "redo"
    | "design";
  onSelect: () => void | Promise<void>;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTemplateId: string;
  activeTab: EditorTabMode;
  canUndo: boolean;
  canRedo: boolean;
  showKeywordHighlights: boolean;
  onJumpToTab: (tab: EditorTabMode) => void;
  onSelectTemplate: (templateId: string, defaultAccent: string) => void;
  onExportPdf: () => Promise<void>;
  onRunAtsCheck: () => void;
  onOpenCopilot?: () => void;
  onFitToOnePage?: () => void;
  onToggleKeywordHighlights: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenDashboard: () => void;
}

const SECTION_COMMANDS: ReadonlyArray<{
  tab: EditorTabMode;
  label: string;
  keywords: string;
  icon: PaletteCommandItem["icon"];
}> = [
  { tab: "profile", label: "Jump to Profile", keywords: "contact name email phone photo", icon: "section" },
  { tab: "summary", label: "Jump to Summary", keywords: "bio overview intro ai generate", icon: "section" },
  { tab: "experience", label: "Jump to Experience", keywords: "work jobs roles bullets", icon: "section" },
  { tab: "projects", label: "Jump to Projects", keywords: "portfolio repos highlights", icon: "section" },
  { tab: "skills", label: "Jump to Skills", keywords: "tech stack tags categories", icon: "section" },
  { tab: "education", label: "Jump to Education", keywords: "degree university college gpa", icon: "section" },
  { tab: "design", label: "Open Design & layout", keywords: "font size spacing margins color order visibility", icon: "design" },
  { tab: "jd-match", label: "Open Job Description Match", keywords: "ats score keywords bullet enhancer", icon: "ats" },
];

function renderItemIcon(icon: PaletteCommandItem["icon"]) {
  switch (icon) {
    case "export":
      return <Download className="h-3.5 w-3.5" aria-hidden="true" />;
    case "ats":
      return <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />;
    case "copilot":
      return <Bot className="h-3.5 w-3.5" aria-hidden="true" />;
    case "fit":
      return <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case "dashboard":
      return <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />;
    case "keywords":
      return <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />;
    case "undo":
      return <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case "redo":
      return <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case "design":
      return <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />;
    case "template":
      return <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />;
    default:
      return <Command className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export function CommandPalette({
  open,
  onOpenChange,
  activeTemplateId,
  activeTab,
  canUndo,
  canRedo,
  showKeywordHighlights,
  onJumpToTab,
  onSelectTemplate,
  onExportPdf,
  onRunAtsCheck,
  onOpenCopilot,
  onFitToOnePage,
  onToggleKeywordHighlights,
  onUndo,
  onRedo,
  onOpenDashboard,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [commandError, setCommandError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const allItems = useMemo<PaletteCommandItem[]>(() => {
    const actions: PaletteCommandItem[] = [
      {
        id: "action-export-pdf",
        group: "Actions",
        label: "Export ATS-safe vector PDF",
        keywords: "download print save pdf resume",
        icon: "export",
        onSelect: onExportPdf,
      },
      {
        id: "action-run-ats",
        group: "Actions",
        label: "Run AI ATS check",
        keywords: "score match job description scan keywords",
        icon: "ats",
        onSelect: onRunAtsCheck,
      },
      ...(onOpenCopilot
        ? [
            {
              id: "action-open-copilot",
              group: "Actions" as const,
              label: "Open Resumix Copilot",
              keywords:
                "copilot ai assistant chat edit shorten reorder rewrite",
              icon: "copilot" as const,
              onSelect: onOpenCopilot,
            },
          ]
        : []),
      ...(onFitToOnePage
        ? [
            {
              id: "action-fit-one-page",
              group: "Actions" as const,
              label: "Fit resume to one page",
              keywords:
                "fit one page 1 page pdf shrink spacing margins trim bullets",
              icon: "fit" as const,
              onSelect: onFitToOnePage,
            },
          ]
        : []),
      {
        id: "action-toggle-keywords",
        group: "Actions",
        label: showKeywordHighlights
          ? "Hide keyword highlights in preview"
          : "Highlight matched & missing keywords in preview",
        keywords: "highlight overlay fix this jd keywords",
        icon: "keywords",
        onSelect: onToggleKeywordHighlights,
      },
      {
        id: "action-undo",
        group: "Actions",
        label: "Undo last change",
        keywords: "revert history back",
        shortcut: "Ctrl+Z",
        disabled: !canUndo,
        icon: "undo",
        onSelect: onUndo,
      },
      {
        id: "action-redo",
        group: "Actions",
        label: "Redo change",
        keywords: "forward history repeat",
        shortcut: "Ctrl+Shift+Z",
        disabled: !canRedo,
        icon: "redo",
        onSelect: onRedo,
      },
      {
        id: "action-open-dashboard",
        group: "Actions",
        label: "Open Resume Hub (Dashboard)",
        keywords: "hub variants home master resume",
        icon: "dashboard",
        onSelect: onOpenDashboard,
      },
    ];

    const sections: PaletteCommandItem[] = SECTION_COMMANDS.map((sec) => ({
      id: `section-${sec.tab}`,
      group: "Jump to section",
      label: sec.label,
      keywords: sec.keywords,
      isCurrent: activeTab === sec.tab,
      icon: sec.icon,
      onSelect: () => onJumpToTab(sec.tab),
    }));

    const templates: PaletteCommandItem[] = TEMPLATE_REGISTRY.map((tpl) => ({
      id: `template-${tpl.id}`,
      group: "Switch template",
      label: `Use template: ${tpl.name}`,
      keywords: `${tpl.id} ${tpl.categories.join(" ")} ${tpl.description}`,
      isCurrent: activeTemplateId === tpl.id,
      icon: "template",
      onSelect: () => onSelectTemplate(tpl.id, tpl.defaultAccentColor),
    }));

    return [...actions, ...sections, ...templates];
  }, [
    activeTab,
    activeTemplateId,
    canRedo,
    canUndo,
    onExportPdf,
    onFitToOnePage,
    onJumpToTab,
    onOpenCopilot,
    onOpenDashboard,
    onRedo,
    onRunAtsCheck,
    onSelectTemplate,
    onToggleKeywordHighlights,
    onUndo,
    showKeywordHighlights,
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems.filter((item) => {
      const hay = `${item.label} ${item.group} ${item.keywords}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [allItems, query]);

  const clampedIndex =
    filteredItems.length === 0
      ? 0
      : Math.min(activeIndex, filteredItems.length - 1);

  const grouped = useMemo(() => {
    const groups: Array<{
      title: PaletteCommandItem["group"];
      items: Array<{ item: PaletteCommandItem; flatIndex: number }>;
    }> = [];
    const map = new Map<
      PaletteCommandItem["group"],
      Array<{ item: PaletteCommandItem; flatIndex: number }>
    >();

    filteredItems.forEach((item, flatIndex) => {
      const list = map.get(item.group) ?? [];
      list.push({ item, flatIndex });
      map.set(item.group, list);
    });

    for (const title of [
      "Actions",
      "Jump to section",
      "Switch template",
    ] as const) {
      const list = map.get(title);
      if (list && list.length > 0) {
        groups.push({ title, items: list });
      }
    }

    return groups;
  }, [filteredItems]);

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery("");
      setActiveIndex(0);
      setCommandError(null);
    }
    onOpenChange(nextOpen);
  };

  const executeItem = async (item: PaletteCommandItem) => {
    if (item.disabled || runningId) return;
    setCommandError(null);
    setRunningId(item.id);
    try {
      await item.onSelect();
      handleClose(false);
    } catch {
      setCommandError("That command failed to complete. Please try again.");
    } finally {
      setRunningId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex(
          (prev) => (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredItems[clampedIndex];
      if (target && !target.disabled) {
        void executeItem(target);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100vw-24px)] max-w-lg gap-0 overflow-hidden p-0"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Command palette</DialogTitle>
          <DialogDescription>
            Search templates, jump to resume sections, export PDF, or run ATS
            checks.
          </DialogDescription>
        </DialogHeader>

        {/* Search Input */}
        <div className="flex items-center gap-2.5 border-b border-hairline px-3.5 py-3">
          <Search
            className="h-4 w-4 shrink-0 text-ink-muted"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls="resumix-command-listbox"
            aria-activedescendant={
              filteredItems[clampedIndex]
                ? `cmd-opt-${filteredItems[clampedIndex].id}`
                : undefined
            }
            aria-label="Search editor commands"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              setCommandError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, section, or template name..."
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {commandError && (
          <div
            role="alert"
            className="border-b border-danger/25 bg-danger-tint px-4 py-2 text-xs text-danger"
          >
            {commandError}
          </div>
        )}

        {/* Results List */}
        <div
          id="resumix-command-listbox"
          role="listbox"
          aria-label="Available commands"
          className="max-h-[340px] overflow-y-auto p-2"
        >
          {grouped.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <p className="text-sm font-medium text-ink">
                No commands match &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-ink-muted">
                Try searching for &ldquo;PDF&rdquo;, &ldquo;ATS&rdquo;,
                &ldquo;Design&rdquo;, or a template name.
              </p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
              >
                Clear search
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {grouped.map((group) => (
                <div key={group.title}>
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {group.title}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map(({ item, flatIndex }) => {
                      const isSelected = flatIndex === clampedIndex;
                      const isBusy = runningId === item.id;
                      return (
                        <button
                          key={item.id}
                          id={`cmd-opt-${item.id}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={item.disabled || Boolean(runningId)}
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={() => void executeItem(item)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                            isSelected
                              ? "bg-accent-tint font-semibold text-accent-ink"
                              : "text-ink hover:bg-surface-subtle"
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            {isBusy ? (
                              <Loader2
                                className="h-3.5 w-3.5 shrink-0 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <span className="shrink-0">
                                {renderItemIcon(item.icon)}
                              </span>
                            )}
                            <span className="truncate">{item.label}</span>
                          </span>

                          <span className="flex shrink-0 items-center gap-2">
                            {item.isCurrent && (
                              <Check
                                className="h-3.5 w-3.5 text-signal"
                                aria-label="Active"
                              />
                            )}
                            {item.shortcut && (
                              <kbd className="rounded-[var(--radius-xs)] border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                                {item.shortcut}
                              </kbd>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-hairline bg-canvas px-3.5 py-2 text-[11px] text-ink-muted">
          <span>↑↓ Navigate · ↵ Run · Esc Close</span>
          <span className="font-mono">Ctrl/Cmd+K</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
