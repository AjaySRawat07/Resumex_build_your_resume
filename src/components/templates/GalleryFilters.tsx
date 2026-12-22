import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { AccentSwatches } from "./AccentSwatches";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { TEMPLATE_FILTER_CATEGORIES, type TemplateGalleryCategory } from "./registry";

type Filters = {
  category: TemplateGalleryCategory;
  accent: string | null;
  onCategory: (category: string) => void;
  onAccent: (accent: string | null) => void;
};

export function AccentPicker({ accent, onAccent }: Pick<Filters, "accent" | "onAccent">) {
  return (
    <div role="group" aria-label="Template colour" className="flex flex-wrap items-center">
      <AccentSwatches
        accent={accent}
        onSelect={(hex) => onAccent(accent === hex ? null : hex)}
      />
      {accent && (
        <Button
          variant="ghost"
          size="icon"
          className="max-[360px]:hidden"
          aria-label="Reset template colour"
          onClick={() => onAccent(null)}
        >
          <RotateCcw />
        </Button>
      )}
    </div>
  );
}

export function GalleryFilters(props: Filters) {
  const categories = (
    <div
      role="group"
      aria-label="Filter templates by category"
      className="flex flex-wrap gap-1.5"
    >
      {TEMPLATE_FILTER_CATEGORIES.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={props.category === name}
          onClick={() => props.onCategory(name)}
          className={cn(
            "min-h-11 rounded-xl px-3 text-sm font-semibold transition-colors",
            props.category === name
              ? "bg-primary text-primary-foreground"
              : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
  return (
    <>
      <div className="hidden flex-wrap items-center justify-between gap-3 border-y border-hairline py-4 lg:flex">
        {categories}
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-ink-muted">Template colour</span>
          <AccentPicker {...props} />
        </div>
      </div>
      <Sheet>
        <SheetTrigger asChild>
          <Button className="max-w-full lg:hidden" variant="outline">
            <SlidersHorizontal /> Filters · {props.category}
            {props.accent && (
              <span className="size-4 rounded-full" style={{ backgroundColor: props.accent }} />
            )}
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="studio max-h-[90dvh] overflow-auto rounded-t-2xl px-4 pb-6"
        >
          <SheetHeader className="px-0">
            <SheetTitle>Filter templates</SheetTitle>
          </SheetHeader>
          {categories}
          <div className="border-t border-hairline pt-4">
            <strong>Template colour</strong>
            <AccentPicker {...props} />
          </div>
          <SheetClose asChild>
            <Button size="lg">Show templates</Button>
          </SheetClose>
        </SheetContent>
      </Sheet>
    </>
  );
}
