"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ResumeData } from "@/types/resume";
import { downloadResumePdf } from "./generateResumePdf";

interface DownloadPdfButtonProps {
  data: ResumeData;
  templateId?: string;
  accentColor?: string;
  fileName?: string;
  label?: string;
  variant?: "shimmer" | "outline" | "subtle";
  size?: "sm" | "default";
  className?: string;
}

export function DownloadPdfButton({
  data,
  templateId = "white-minimalist-timeline",
  accentColor = "#1E40AF",
  fileName,
  label = "Download PDF",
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
        fileName,
      });
      toast.success("ATS-ready vector PDF downloaded", {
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
      {isExporting ? "Exporting..." : label}
    </Button>
  );
}
