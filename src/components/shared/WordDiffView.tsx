"use client";

import { useMemo } from "react";
import { cn } from "cn";
import { computeWordDiff } from "@/lib/word-diff";

interface WordDiffViewProps {
  before: string;
  after: string;
  className?: string;
}

export function WordDiffView({ before, after, className }: WordDiffViewProps) {
  const parts = useMemo(() => computeWordDiff(before, after), [before, after]);

  if (parts.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Word-level before and after comparison"
      className={cn(
          "rounded-xl border border-hairline bg-surface p-3 text-sm leading-relaxed wrap-anywhere text-ink",
        className
      )}
    >
      {parts.map((part, idx) => {
        const spacer = idx < parts.length - 1 ? " " : "";
        if (part.type === "removed") {
          return (
            <span key={idx}>
              <del className="rounded-[2px] bg-danger-tint px-1 py-0.5 text-danger line-through">
                {part.value}
              </del>
              {spacer}
            </span>
          );
        }
        if (part.type === "added") {
          return (
            <span key={idx}>
              <ins className="rounded-[2px] bg-signal-tint px-1 py-0.5 font-medium text-signal no-underline">
                {part.value}
              </ins>
              {spacer}
            </span>
          );
        }
        return (
          <span key={idx}>
            {part.value}
            {spacer}
          </span>
        );
      })}
    </div>
  );
}
