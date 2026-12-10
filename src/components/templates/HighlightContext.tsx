"use client";

import { createContext, useContext } from "react";
import {
  evaluateBulletNeedFix,
  tokenizeHighlightedText,
  type FixBulletTarget,
} from "@/lib/keyword-highlight";

export interface PreviewHighlightContextValue {
  enabled: boolean;
  matchedKeywords: string[];
  onFixBullet?: (target: FixBulletTarget) => void;
}

export const PreviewHighlightContext =
  createContext<PreviewHighlightContextValue>({
    enabled: false,
    matchedKeywords: [],
  });

export function usePreviewHighlight() {
  return useContext(PreviewHighlightContext);
}

export function HighlightedText({ text }: { text: string }) {
  const { enabled, matchedKeywords } = usePreviewHighlight();
  if (!enabled || matchedKeywords.length === 0 || !text) {
    return <>{text}</>;
  }

  const segments = tokenizeHighlightedText(text, matchedKeywords);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.highlighted ? (
          <mark
            key={idx}
            className="rounded-[2px] bg-[#D1FAE5] px-0.5 text-[#065F46]"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </>
  );
}

export function HighlightedBullet({
  text,
  target,
}: {
  text: string;
  target: FixBulletTarget;
}) {
  const { enabled, matchedKeywords, onFixBullet } = usePreviewHighlight();

  if (!enabled) {
    return <>{text}</>;
  }

  const { needsFix, reason } = evaluateBulletNeedFix(text, matchedKeywords);

  return (
    <span className="inline">
      <HighlightedText text={text} />
      {onFixBullet && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFixBullet(target);
          }}
          title={
            needsFix
              ? `${reason} — click to open AI rewrite`
              : "Open AI rewrite for this bullet"
          }
          className="resumix-fix-bullet-btn pointer-events-auto ml-1.5 inline-flex cursor-pointer items-center rounded-[3px] border px-1.5 py-0.2 align-baseline font-sans text-[9.5px] font-semibold leading-tight transition-colors"
          style={
            needsFix
              ? {
                  backgroundColor: "#FEF3C7",
                  borderColor: "#D97706",
                  color: "#92400E",
                }
              : {
                  backgroundColor: "#EFF6FF",
                  borderColor: "#93C5FD",
                  color: "#1E40AF",
                }
          }
        >
          {needsFix ? "Fix this" : "Rewrite"}
        </button>
      )}
    </span>
  );
}
