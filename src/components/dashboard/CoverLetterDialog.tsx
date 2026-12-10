"use client";

import { useState } from "react";
import { Check, Copy, Download, FileText, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { SerializedResumeRecord } from "@/actions/resume";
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
  onTextChange: (next: string) => void;
  onRegenerate: (variant: SerializedResumeRecord) => void;
}

export function CoverLetterDialog({
  open,
  onOpenChange,
  variant,
  subject,
  text,
  isGenerating,
  onTextChange,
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-accent-ink" aria-hidden="true" />
            AI cover letter
            {variant?.companyName ? ` — ${variant.companyName}` : ""}
          </DialogTitle>
          <DialogDescription>
            Drafted by Gemini 2.5 Flash from your resume achievements and target
            role details. Review and edit before sending.
          </DialogDescription>
        </DialogHeader>

        {isGenerating ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center space-y-2.5 text-center">
            <Loader2
              className="h-7 w-7 animate-spin text-accent-ink"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-ink">
              Drafting your cover letter...
            </p>
            <p className="text-xs text-ink-muted">
              Aligning your resume metrics to{" "}
              {variant?.companyName || variant?.targetRole || "the target role"}.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {subject && (
              <div className="rounded-md border border-hairline bg-canvas px-3 py-2 text-xs">
                <span className="font-semibold text-ink-muted">Subject: </span>
                <span className="font-medium text-ink">{subject}</span>
              </div>
            )}

            <Textarea
              label="Cover letter body"
              rows={11}
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
            />

            <DialogFooter className="flex-wrap justify-between sm:justify-between">
              <Button
                variant="ghost"
                size="sm"
                disabled={!variant}
                onClick={() => variant && onRegenerate(variant)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Regenerate
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!text.trim()}
                  onClick={handleDownloadTxt}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download .txt
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  disabled={!text.trim()}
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
        )}
      </DialogContent>
    </Dialog>
  );
}
