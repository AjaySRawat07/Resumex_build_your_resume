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
  className?: string;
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
  className,
}: ScaledTemplatePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(initialScale);

  useEffect(() => {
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
  }, []);

  const entry = getTemplateFromRegistry(templateId);

  const rendered = (
    <PresetTemplateRenderer
      preset={entry}
      data={data}
      accentColor={accentColor}
      designConfig={designConfig}
    />
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full overflow-hidden bg-white select-none",
        className
      )}
      style={{ aspectRatio: `${BASE_WIDTH} / ${BASE_HEIGHT}` }}
    >
      <div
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
    </div>
  );
}
