"use client";

import { useState } from "react";
import { Check, Copy, Download, FileText, RefreshCw, Square } from "lucide-react";
import { toast } from "sonner";
import type { SerializedResumeRecord } from "@/actions/resume";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface CoverLetterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: SerializedResumeRecord | null;
  subject: string;
  text: string;
  isGenerating: boolean;
  error: string | null;
  usageRefreshKey: number;
  onTextChange: (next: string) => void;
  onStop: () => void;
  onRegenerate: (variant: SerializedResumeRecord) => void;
}

export function CoverLetterDialog({
  open,
  onOpenChange,
  variant,
  subject,
  text,
  isGenerating,
  error,
  usageRefreshKey,
  onTextChange,
  onStop,
  onRegenerate,
}: CoverLetterDialogProps) {
  const [copied, setCopied] = useState(false);

  const buildPlainText = () =>
    subject ? `Subject: ${subject}\n\n${text}` : text;

  const handleCopy = async () => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(buildPlainText());
      setCopied(true);
      toast.success("Cover letter copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Clipboard blocked — copy the text directly from the field.");
    }
  };

  const handleDownloadTxt = () => {
    if (!text.trim() || !variant) return;
    const safeCompany = (variant.companyName || "Cover_Letter")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const blob = new Blob([buildPlainText()], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeCompany}_Cover_Letter_Resumix.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && isGenerating) onStop();
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-accent-ink" aria-hidden="true" />
            AI cover letter
            {variant?.companyName ? ` — ${variant.companyName}` : ""}
          </DialogTitle>
          <DialogDescription>
            Streamed live by Gemini Flash using only achievements from your
            resume. Stop anytime or edit directly below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5">
          <AiUsageMeter refreshKey={usageRefreshKey} />

          {subject && (
            <div className="rounded-md border border-hairline bg-canvas px-3 py-2 text-xs">
              <span className="font-semibold text-ink-muted">Subject: </span>
              <span className="font-medium text-ink">{subject}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-md border border-danger/25 bg-danger-tint px-3 py-2 text-xs text-danger"
            >
              <span>{error}</span>
              {variant && (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => onRegenerate(variant)}
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Retry
                </Button>
              )}
            </div>
          )}

          <Textarea
            label={isGenerating ? "Streaming cover letter..." : "Cover letter body"}
            rows={11}
            value={text}
            readOnly={isGenerating}
            placeholder={
              isGenerating
                ? "Streaming tailored cover letter from Gemini Flash..."
                : "Generated cover letter appears here..."
            }
            onChange={(e) => onTextChange(e.target.value)}
          />

          <DialogFooter className="flex-wrap justify-between sm:justify-between">
            <div className="flex items-center gap-2">
              {isGenerating ? (
                <Button variant="destructive" size="sm" onClick={onStop}>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop streaming
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!variant}
                  onClick={() => variant && onRegenerate(variant)}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry / Regenerate
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!text.trim() || isGenerating}
                onClick={handleDownloadTxt}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download .txt
              </Button>
              <Button
                variant="default"
                size="sm"
                disabled={!text.trim() || isGenerating}
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy letter
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
