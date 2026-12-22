"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";
import {
  PreviewHighlightContext,
  type PreviewHighlightContextValue,
} from "@/components/templates/HighlightContext";
import { PresetTemplateRenderer } from "@/components/templates/PresetTemplateRenderer";
import { getTemplateFromRegistry } from "@/components/templates/registry";

const BASE_WIDTH = 794;
const BASE_HEIGHT = 1123;

interface ScaledTemplatePreviewProps {
  templateId: string;
  data: ResumeData;
  accentColor?: string | null;
  designConfig?: Partial<ResumeDesignConfig> | null;
  highlightOverlay?: PreviewHighlightContextValue;
  initialScale?: number;
  /** Show the entire draft in reading views, keeping gallery thumbnails at A4. */
  fullLength?: boolean;
  className?: string;
  /**
   * When true, defers mounting the full A4 template DOM tree and ResizeObserver
   * until the card enters (or nears) the viewport via IntersectionObserver.
   */
  lazy?: boolean;
  /**
   * Marks the scaled preview as decorative visual artwork (`aria-hidden="true"`)
   * so miniature gallery thumbnails do not pollute page heading order or button labels.
   */
  inertPreview?: boolean;
  /** Optional callback reporting a quick HTML height page estimate (1, 2, ...). */
  onEstimatedPagesChange?: (pages: number) => void;
}

/**
 * Scales a 794x1123 A4 React template component cleanly to fit its container width
 * with pointer-events disabled for crisp card & modal previews.
 */
export function ScaledTemplatePreview({
  templateId,
  data,
  accentColor,
  designConfig,
  highlightOverlay,
  initialScale = 0.34,
  fullLength = false,
  className,
  lazy = false,
  inertPreview = false,
  onEstimatedPagesChange,
}: ScaledTemplatePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const onEstimatedPagesRef = useRef(onEstimatedPagesChange);
  const [contentHeight, setContentHeight] = useState(BASE_HEIGHT);
  const [scale, setScale] = useState(initialScale);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(!lazy);

  useEffect(() => {
    onEstimatedPagesRef.current = onEstimatedPagesChange;
  }, [onEstimatedPagesChange]);

  // Lazy-mount offscreen cards via IntersectionObserver
  useEffect(() => {
    if (hasEnteredViewport) return;
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setHasEnteredViewport(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEnteredViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "220px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEnteredViewport]);

  // Only attach ResizeObserver once the template is actually mounted
  useEffect(() => {
    if (!hasEnteredViewport) return;
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / BASE_WIDTH);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEnteredViewport]);

  useEffect(() => {
    if (!hasEnteredViewport || (!fullLength && !onEstimatedPagesChange)) return;
    const node = contentRef.current;
    if (!node) return;

    const reportHeight = () => {
      const target = (node.firstElementChild as HTMLElement | null) ?? node;
      const height = Math.max(target.scrollHeight, node.scrollHeight);
      if (height > 0) {
        if (fullLength) setContentHeight(Math.max(BASE_HEIGHT, height));
        const est = Math.max(1, Math.ceil((height - 16) / BASE_HEIGHT));
        onEstimatedPagesRef.current?.(est);
      }
    };

    const observer = new ResizeObserver(reportHeight);
    observer.observe(node);
    if (node.firstElementChild) {
      observer.observe(node.firstElementChild);
    }
    return () => observer.disconnect();
  }, [hasEnteredViewport, fullLength, onEstimatedPagesChange, templateId, data, designConfig]);

  const entry = getTemplateFromRegistry(templateId);

  const rendered = hasEnteredViewport ? (
    <PresetTemplateRenderer
      preset={entry}
      data={data}
      accentColor={accentColor}
      designConfig={designConfig}
    />
  ) : null;

  return (
    <div
      ref={containerRef}
      aria-hidden={inertPreview || undefined}
      className={cn(
        "relative w-full overflow-hidden bg-white select-none",
        className
      )}
      style={{
        aspectRatio: `${BASE_WIDTH} / ${fullLength ? contentHeight : BASE_HEIGHT}`,
        ...(lazy
          ? {
              contentVisibility: "auto",
              containIntrinsicSize: "260px 368px",
            }
          : undefined),
      }}
    >
      {hasEnteredViewport ? (
        <div
          ref={contentRef}
          className="pointer-events-none origin-top-left"
          style={{
            width: `${BASE_WIDTH}px`,
            height: `${BASE_HEIGHT}px`,
            transform: `scale(${scale})`,
          }}
        >
          {highlightOverlay?.enabled ? (
            <PreviewHighlightContext.Provider value={highlightOverlay}>
              {rendered}
            </PreviewHighlightContext.Provider>
          ) : (
            rendered
          )}
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full w-full flex-col justify-between p-4"
        >
          <div className="space-y-2">
            <div className="h-3 w-1/2 rounded-xs bg-slate-200/80" />
            <div className="h-2 w-1/3 rounded-xs bg-slate-200/60" />
            <div className="mt-3 h-px w-full bg-slate-200/70" />
          </div>
          <div className="space-y-2 py-3">
            <div className="h-2 w-full rounded-xs bg-slate-100" />
            <div className="h-2 w-11/12 rounded-xs bg-slate-100" />
            <div className="h-2 w-5/6 rounded-xs bg-slate-100" />
            <div className="mt-3 h-2 w-full rounded-xs bg-slate-100" />
            <div className="h-2 w-10/12 rounded-xs bg-slate-100" />
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-2/3 rounded-xs bg-slate-100" />
            <div className="h-2 w-1/2 rounded-xs bg-slate-100" />
          </div>
        </div>
      )}
    </div>
  );
}
