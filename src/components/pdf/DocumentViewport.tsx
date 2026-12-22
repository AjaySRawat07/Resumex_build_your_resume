"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./document.css";

const zoomSteps = [75, 100, 125, 150, 175, 200, 225, 250, 275, 300];

// Keep reading position in the host, independent of PDF generation and tab lifetimes.
export function useDocumentView() {
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState<number | "page">(100);
  const positionRef = useRef({ x: 0, y: 0 });
  return { page, setPage, zoom, setZoom, positionRef };
}

export type DocumentView = ReturnType<typeof useDocumentView>;

interface Props {
  view: DocumentView;
  pages?: number;
  info?: ReactNode;
  children: ReactNode;
  above?: ReactNode;
}

export function DocumentViewport({ view, pages, info, children, above }: Props) {
  const { page, setPage, zoom, setZoom, positionRef } = view;
  const scroller = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const hasLegend = Boolean(above);
  const wasVisible = useRef(hasLegend);
  useLayoutEffect(() => {
    if (hasLegend && !wasVisible.current) {
      positionRef.current = { x: 0, y: 0 };
      scroller.current!.scrollTo(0, 0);
    }
    wasVisible.current = hasLegend;
  }, [hasLegend, positionRef]);

  // Use fractions so rotating a phone or expanding the panel keeps the same location.
  useLayoutEffect(() => {
    const el = scroller.current!;
    let dx = 0;
    let dy = 0;
    let left = 0;
    let top = 0;
    function restore() {
      if (!el.clientWidth) return;
      dx = el.scrollWidth - el.clientWidth;
      dy = el.scrollHeight - el.clientHeight;
      el.scrollLeft = positionRef.current.x * dx;
      el.scrollTop = positionRef.current.y * dy;
      // Retain the precise fractions when browsers round restored offsets to pixels.
      left = el.scrollLeft;
      top = el.scrollTop;
    }
    function remember() {
      // A phone can resize in several passes, firing scroll before ResizeObserver.
      if (el.scrollLeft !== left && dx > 0 && dx === el.scrollWidth - el.clientWidth) {
        left = el.scrollLeft;
        positionRef.current.x = left / dx;
      }
      if (el.scrollTop !== top && dy > 0 && dy === el.scrollHeight - el.clientHeight) {
        top = el.scrollTop;
        positionRef.current.y = top / dy;
      }
    }
    el.addEventListener("scroll", remember, { passive: true });
    restore();
    const observer = new ResizeObserver(restore);
    observer.observe(el);
    observer.observe(paper.current!);
    return () => {
      el.removeEventListener("scroll", remember);
      observer.disconnect();
    };
  }, [zoom, page, positionRef]);

  function changePage(next: number) {
    if (!pages || next < 1 || next > pages || next === page) return;
    positionRef.current = { x: 0, y: 0 };
    setPage(next);
  }

  function stepZoom(direction: number) {
    if (zoom === "page") {
      if (direction < 0) return;
      const viewport = scroller.current!;
      const padding = parseFloat(getComputedStyle(viewport).paddingLeft);
      const width = Math.min(800, viewport.clientWidth - 2 * padding);
      setZoom(paper.current!.clientWidth >= width - 1 ? 125 : 100);
      return;
    }
    const index = zoomSteps.indexOf(zoom);
    setZoom(zoomSteps[index + direction] ?? zoom);
  }

  return (
    <div className="document-view @container flex min-h-0 flex-1 flex-col print:block">
      <div
        ref={scroller}
        data-viewport=""
        role="region"
        aria-label={pages !== undefined ? "PDF document" : "Resume document"}
        tabIndex={0}
        className="document-scroll min-h-0 flex-1 overflow-auto overscroll-contain p-3 @[400px]:p-5 print:overflow-visible print:p-0"
        onKeyDown={(event) => {
          if (
            event.target !== event.currentTarget ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey
          )
            return;
          const key = event.key;
          if (key === "+" || key === "=") stepZoom(1);
          else if (key === "-") stepZoom(-1);
          else if (key === "0") setZoom(100);
          else if (pages && key === "PageDown") changePage(page + 1);
          else if (pages && key === "PageUp") changePage(page - 1);
          else return;
          event.preventDefault();
        }}
      >
        {above}
        <div
          ref={paper}
          className="document-paper mx-auto overflow-hidden rounded bg-white print:shadow-none"
          style={{
            width:
              zoom === "page" ? "min(100%, 800px, 70.7cqh)" : `min(${zoom}%, ${8 * zoom}px)`,
          }}
        >
          {children}
        </div>
      </div>
      <div className="document-controls flex shrink-0 items-center justify-between gap-1 border-t border-hairline bg-surface px-1 py-1 text-sm font-bold tabular-nums @[400px]:px-4 print:hidden">
        {pages === 0 ? (
          <span />
        ) : pages ? (
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous PDF page"
              disabled={page <= 1}
              onClick={() => changePage(page - 1)}
            >
              <ChevronLeft />
            </Button>
            <label className="relative flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-1 text-xs has-focus-visible:ring-2 has-focus-visible:ring-accent-ink @[400px]:text-sm">
              <span aria-live="polite" className="whitespace-nowrap">
                {page}{" "}
                <span className="font-medium text-ink-muted">
                  {pages > 9 ? "/" : "of"} {pages}
                </span>
              </span>
              {pages > 1 && (
                <ChevronDown className="hidden @[350px]:block" size={14} aria-hidden />
              )}
              {pages > 1 && (
                <select
                  aria-label="Go to PDF page"
                  value={page}
                  className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
                  onChange={(event) => changePage(Number(event.target.value))}
                >
                  {Array.from({ length: pages }, (_, i) => (
                    <option key={i} value={i + 1}>
                      Page {i + 1}
                    </option>
                  ))}
                </select>
              )}
            </label>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next PDF page"
              disabled={page >= pages}
              onClick={() => changePage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : (
          info
        )}
        <div className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            disabled={zoom === "page" || zoom === zoomSteps[0]}
            onClick={() => stepZoom(-1)}
          >
            <Minus />
          </Button>
          <label className="relative flex h-11 min-w-16 items-center justify-center gap-1 rounded-lg text-xs hover:bg-surface-subtle has-focus-visible:ring-2 has-focus-visible:ring-accent-ink @[400px]:min-w-20 @[400px]:text-sm">
            <span>{zoom === "page" ? "Page" : `${zoom}%`}</span>
            <ChevronDown size={14} aria-hidden />
            <select
              aria-label="Zoom level"
              value={zoom}
              className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
              onChange={(event) =>
                setZoom(event.target.value === "page" ? "page" : Number(event.target.value))
              }
            >
              <option value="page">
                {pages === undefined ? "Fit one A4 page" : "Fit whole page"}
              </option>
              {zoomSteps.map((step) => (
                <option
                  value={step}
                  key={step}
                  label={step === 100 ? "Fit width · 100%" : `${step}%`}
                />
              ))}
            </select>
          </label>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            disabled={zoom === zoomSteps.at(-1)}
            onClick={() => stepZoom(1)}
          >
            <Plus />
          </Button>
        </div>
      </div>
    </div>
  );
}
