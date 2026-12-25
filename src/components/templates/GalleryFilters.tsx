import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { AccentSwatches } from "./AccentSwatches";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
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
  count: number;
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

const quickStyles: TemplateGalleryCategory[] = [
  "All Templates",
  "ATS Simple",
  "Minimalist",
  "Modern",
];
const moreStyles = TEMPLATE_FILTER_CATEGORIES.filter((name) => !quickStyles.includes(name));

export function GalleryFilters({ category, count, onCategory, ...colour }: Filters) {
  const more = moreStyles.includes(category);
  const results = `${count} ${count === 1 ? "template" : "templates"}`;
  function categoryButton(name: TemplateGalleryCategory) {
    return (
      <button
        key={name}
        type="button"
        aria-pressed={category === name}
        onClick={() => onCategory(name)}
        className="min-h-11 rounded-xl px-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:px-3"
      >
        {name}
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 lg:border-y lg:border-hairline lg:py-3">
      <div
        role="group"
        aria-label="Filter templates by category"
        className="hidden items-center gap-1 lg:flex"
      >
        {quickStyles.map(categoryButton)}
        <Select
          aria-label="More template styles"
          className={cn(
            "rounded-xl text-sm font-semibold",
            more ? "border-primary bg-accent-tint text-accent-ink" : "text-ink-muted"
          )}
          value={more ? category : ""}
          onChange={(event) => onCategory(event.target.value)}
        >
          <option value="" disabled>
            More styles
          </option>
          {moreStyles.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
      </div>
      <div className="hidden items-center gap-2 lg:flex">
        <span className="text-sm font-semibold text-ink-muted">Colour</span>
        <div className="min-w-[308px]">
          <AccentPicker {...colour} />
        </div>
      </div>
      <Sheet>
        <SheetTrigger asChild>
          <Button className="max-w-full lg:hidden" variant="outline">
            <SlidersHorizontal /> Filters{category !== "All Templates" && ` · ${category}`}
            {colour.accent && (
              <span
                className="size-4 rounded-full ring-1 ring-ink/20"
                style={{ backgroundColor: colour.accent }}
              />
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
          <div
            role="group"
            aria-label="Filter templates by category"
            className="grid grid-cols-2 gap-1 min-[440px]:grid-cols-3"
          >
            {TEMPLATE_FILTER_CATEGORIES.map(categoryButton)}
          </div>
          <div className="border-t border-hairline pt-4">
            <strong>Template colour</strong>
            <AccentPicker {...colour} />
          </div>
          <SheetClose asChild>
            <Button size="lg">Show templates ({count})</Button>
          </SheetClose>
        </SheetContent>
      </Sheet>
      <span role="status" className="text-sm font-semibold text-ink-muted lg:sr-only">
        {results}
      </span>
    </div>
  );
}
