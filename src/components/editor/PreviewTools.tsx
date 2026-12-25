import {
  Check,
  ChevronDown,
  FileDown,
  FileText,
  Highlighter,
  Maximize,
  Minimize,
  Minimize2,
  ScanText,
} from "lucide-react";
import { AccentSwatches } from "@/components/templates/AccentSwatches";
import { cn } from "cn";
import { TEMPLATE_REGISTRY, type TemplatePresetConfig } from "@/components/templates/registry";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type View = "human" | "xray" | "pdf";
interface Props {
  template: TemplatePresetConfig;
  accentColor: string;
  onTemplate: (id: string, accent: string) => void;
  onColour: (accent: string) => void;
  children: React.ReactNode;
  view: View;
  onView: (view: View) => void;
  highlights: boolean;
  onHighlight: () => void;
  expanded: boolean;
  onExpand: () => void;
  onFit: () => void;
}

const views = [
  { id: "human", label: "Resume", icon: FileText },
  { id: "xray", label: "ATS text", icon: ScanText },
  { id: "pdf", label: "PDF", icon: FileDown },
] as const;

export function PreviewTools({
  children,
  view,
  onView,
  highlights,
  onHighlight,
  expanded,
  onExpand,
  onFit,
  ...template
}: Props) {
  const Expand = expanded ? Minimize : Maximize;
  const label = expanded ? "Exit expanded preview" : "Expand preview";
  return (
    <Tabs
      value={view}
      onValueChange={(value) => onView(value as View)}
      className="@container h-full min-h-0 gap-0 print:block print:h-auto"
    >
      <div
        data-compact={!expanded && view === "human" ? "" : undefined}
        className="preview-actions shrink-0 border-b border-hairline bg-surface print:hidden"
      >
        <div className="@container mx-auto flex max-w-[840px] items-center gap-2 px-2 @[440px]:gap-4 @[440px]:px-5">
          <TabsList aria-label="Preview inspection mode" className="flex-1 gap-0 border-0">
            {views.map(({ id, label, icon: Icon }) => (
              <TabsTrigger
                key={id}
                value={id}
                className="min-h-12 flex-1 gap-2 border-b-[3px] px-1 text-sm font-bold whitespace-nowrap hover:text-ink focus-visible:-outline-offset-4! focus-visible:ring-0 data-[state=active]:border-accent-ink data-[state=active]:font-bold data-[state=active]:text-accent-ink @[480px]:min-h-14"
              >
                <Icon className="hidden size-[18px] @[410px]:inline" aria-hidden />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="h-5 w-px bg-hairline" />
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            onClick={onExpand}
          >
            <Expand className="size-[18px]" />
          </Button>
        </div>
        {!expanded && view !== "xray" && (
          <div
            className={cn(
              "@container border-t border-hairline",
              view === "pdf" && "hidden lg:block"
            )}
          >
            <div className="mx-auto flex max-w-[840px] items-center gap-2 px-3 py-2 @[440px]:px-5">
              <TemplatePicker {...template} />
              {view === "human" && (
                <Button
                  variant={highlights ? "accent" : "outline"}
                  aria-pressed={highlights}
                  onClick={onHighlight}
                  aria-label="Keywords"
                  title="Highlight keywords"
                  className="min-w-11 px-3"
                >
                  <Highlighter />
                  <span className="hidden @[560px]:inline">Keywords</span>
                </Button>
              )}
              <Button
                variant="outline"
                data-testid="fit-to-one-page-btn"
                onClick={onFit}
                title="Fit resume to one page"
                className="gap-1.5 px-2.5"
              >
                <Minimize2 /> Fit <span className="hidden @[470px]:inline">to a page</span>
              </Button>
            </div>
          </div>
        )}
      </div>
      <TabsContent
        value={view}
        className="flex min-h-0 flex-1 flex-col overflow-hidden print:block print:overflow-visible"
      >
        {children}
      </TabsContent>
    </Tabs>
  );
}

function TemplatePicker({
  template: activeTemplate,
  accentColor,
  onTemplate: setTemplateAndAccent,
  onColour: setAccentColor,
}: Pick<Props, "template" | "accentColor" | "onTemplate" | "onColour">) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="min-w-0 flex-1 justify-start px-3"
          aria-label={activeTemplate.name}
          title={activeTemplate.name}
        >
          <span
            aria-hidden
            className="size-3.5 shrink-0 rounded-full ring-1 ring-ink/15"
            style={{ backgroundColor: accentColor }}
          />
          <span className="truncate @max-[268px]:hidden">{activeTemplate.name}</span>
          <ChevronDown className="ml-auto h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Choose a template and colour"
        collisionPadding={8}
        className="studio flex flex-col max-h-[min(75dvh,var(--radix-popover-content-available-height))] w-[min(19rem,94vw)] overflow-auto rounded-xl border-hairline bg-surface p-3 shadow-e3"
      >
        <div className="flex min-h-0 flex-col gap-2">
          <p className="shrink-0 text-xs font-semibold text-ink">
            Switch template ({TEMPLATE_REGISTRY.length})
          </p>
          <div className="min-h-12 max-h-64 space-y-1 overflow-y-auto pr-1">
            {TEMPLATE_REGISTRY.map((tpl) => {
              const isCurrent = tpl.id === activeTemplate.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => {
                    setTemplateAndAccent(tpl.id, tpl.defaultAccentColor);
                  }}
                  className={cn(
                    "flex min-h-11 w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                    isCurrent
                      ? "bg-accent-tint font-semibold text-accent-ink"
                      : "text-ink hover:bg-surface-subtle"
                  )}
                >
                  <span>{tpl.name}</span>
                  {isCurrent && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <div className="shrink-0 border-t border-hairline pt-1">
            <div
              role="group"
              aria-label="Template colour"
              className="flex flex-wrap items-center"
            >
              <AccentSwatches accent={accentColor} onSelect={setAccentColor} />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
