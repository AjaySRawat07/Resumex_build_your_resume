import { useState, type CSSProperties, type ReactNode } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "cn";

const initial = 49;
const clamp = (value: number) => Math.max(40, Math.min(60, Math.round(value)));

export function EditorSplit({
  expanded,
  ready,
  children,
}: {
  expanded: boolean;
  ready: boolean;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(initial);
  return (
    <main
      id="main-content"
      aria-busy={!ready}
      tabIndex={-1}
      className={cn(
        "grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] print:block",
        expanded
          ? "[&>:not(h1):not([data-panel=preview])]:hidden"
          : "lg:grid-cols-[clamp(172px,14.6vw,210px)_minmax(0,var(--form))_minmax(0,var(--preview))]"
      )}
      style={{ "--form": `${width}fr`, "--preview": `${100 - width}fr` } as CSSProperties}
    >
      <h1 className="sr-only">Resume editor</h1>
      {children}
      <div
        role="separator"
        aria-label="Resize editor and preview"
        aria-orientation="vertical"
        aria-valuenow={width}
        aria-valuetext={`Editor ${width}%, preview ${100 - width}%`}
        aria-valuemin={40}
        aria-valuemax={60}
        tabIndex={0}
        title="Drag to resize · Double-click to reset"
        className="group relative z-10 col-start-3 row-start-1 hidden w-3 -translate-x-1/2 cursor-col-resize touch-none items-center justify-center justify-self-start outline-none select-none hover:bg-accent-ink/10 focus-visible:bg-accent-ink/15 lg:flex print:hidden"
        onDoubleClick={() => setWidth(initial)}
        onPointerDown={(event) => {
          if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const handle = event.currentTarget;
          if (!handle.hasPointerCapture(event.pointerId)) return;
          const grid = handle.parentElement!;
          const { right } = grid.getBoundingClientRect();
          const start = grid.querySelector("nav")!.getBoundingClientRect().right;
          const available = right - start;
          setWidth(clamp((100 * (event.clientX - start)) / available));
        }}
        onKeyDown={(event) => {
          const positions: Record<string, number> = {
            ArrowLeft: width - 2,
            ArrowRight: width + 2,
            Home: 40,
            End: 60,
            Enter: initial,
          };
          if (positions[event.key] === undefined) return;
          event.preventDefault();
          setWidth(clamp(positions[event.key]));
        }}
      >
        <span className="flex h-12 shrink-0 items-center rounded-full border border-hairline bg-surface text-ink-muted shadow-e1 group-hover:text-accent-ink group-focus-visible:ring-2 group-focus-visible:ring-accent-ink">
          <GripVertical size={14} aria-hidden />
        </span>
      </div>
    </main>
  );
}
