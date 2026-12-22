"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";
import { downloadResumePdf } from "./generateResumePdf";

interface DownloadPdfButtonProps {
  data: ResumeData;
  templateId?: string;
  accentColor?: string;
  designConfig?: Partial<ResumeDesignConfig> | null;
  fileName?: string;
  label?: string;
  compact?: boolean;
  variant?: "shimmer" | "outline" | "subtle";
  size?: "sm" | "default";
  className?: string;
}

export function DownloadPdfButton({
  data,
  templateId = "white-minimalist-timeline",
  accentColor = "#1E40AF",
  designConfig,
  fileName,
  label = "Download PDF",
  compact = false,
  variant = "shimmer",
  size = "sm",
  className,
}: DownloadPdfButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleClick = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const savedName = await downloadResumePdf({
        data,
        templateId,
        accentColor,
        designConfig,
        fileName,
      });
      toast.success("PDF downloaded", {
        description: savedName,
      });
    } catch {
      toast.error("Could not generate PDF", {
        description: "Verify your resume content and try again.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const buttonVariant =
    variant === "outline"
      ? "outline"
      : variant === "subtle"
        ? "ghost"
        : "default";

  return (
    <Button
      variant={buttonVariant}
      size={size === "sm" ? "sm" : "default"}
      loading={isExporting}
      onClick={handleClick}
      className={className}
    >
      {!isExporting && <Download className="h-3.5 w-3.5" aria-hidden="true" />}
      {compact ? <><span className="hidden sm:inline">{isExporting ? "Exporting…" : label}</span><span className="sm:hidden">PDF</span></> : isExporting ? "Exporting..." : label}
    </Button>
  );
}
