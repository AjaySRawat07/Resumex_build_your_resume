"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { Button } from "@/components/ui/button";
import { cn } from "cn";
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
  accentColor = "#4F46E5",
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
        description: "Please verify your resume content and try again.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (variant === "outline" || variant === "subtle") {
    return (
      <Button
        type="button"
        variant={variant === "outline" ? "outline" : "ghost"}
        size={size}
        disabled={isExporting}
        onClick={handleClick}
        className={cn(
          variant === "outline"
            ? "border-zinc-200 bg-white text-slate-700 hover:bg-slate-50"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
          className
        )}
      >
        {isExporting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        {isExporting ? "Exporting..." : label}
      </Button>
    );
  }

  return (
    <ShimmerButton
      type="button"
      size={size === "sm" ? "sm" : "md"}
      disabled={isExporting}
      onClick={handleClick}
      className={cn("h-9 rounded-lg px-3.5", className)}
    >
      {isExporting ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="h-3.5 w-3.5" />
      )}
      {isExporting ? "Generating PDF..." : label}
    </ShimmerButton>
  );
}
