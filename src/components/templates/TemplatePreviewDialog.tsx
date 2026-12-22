import { useState } from "react";
import Link from "next/link";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { loginPath } from "@/lib/access";
import type { ResumeData } from "@/types/resume";
import { ATS_XRAY_MEASURED_PASS_IDS } from "./ats-xray-results";
import { AccentPicker } from "./GalleryFilters";
import type { TemplatePresetConfig } from "./registry";
import { ScaledTemplatePreview } from "./ScaledTemplatePreview";

interface PreviewProps {
  template: TemplatePresetConfig;
  data: ResumeData;
  accent: string | null;
  onAccent: (accent: string | null) => void;
  onClose: () => void;
  restoreFocus: () => void;
  onUse: () => void;
  signedIn: boolean;
}

export function TemplatePreviewDialog({
  template,
  data,
  accent,
  onAccent,
  onClose,
  restoreFocus,
  onUse,
  signedIn,
}: PreviewProps) {
  const [zoom, setZoom] = useState(100);
  const selection = new URLSearchParams({ template: template.id });
  if (accent) selection.set("accent", accent);
  const passed = ATS_XRAY_MEASURED_PASS_IDS.has(template.id);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
        className="studio flex h-[94dvh] w-[96vw] max-w-[96vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
      >
        <div className="border-b border-hairline p-4 pr-16 sm:px-6 sm:pr-16">
          <DialogTitle className="text-lg">{template.name}</DialogTitle>
          <DialogDescription className="mt-1 text-sm">
            {passed
              ? "Clear text order · Text extracted from our sample PDF followed the reading order."
              : "A4 resume preview"}
          </DialogDescription>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="A4 preview"
          className="min-h-0 flex-1 overflow-auto bg-canvas p-3 sm:p-5"
        >
          <div
            className="a4-paper-sheet mx-auto shadow-e2"
            style={{ width: `min(${zoom}%, ${5.8 * zoom}px)` }}
          >
            <ScaledTemplatePreview
              templateId={template.id}
              data={data}
              accentColor={accent ?? template.defaultAccentColor}
              initialScale={0.73}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-hairline px-3 py-2 sm:px-5">
          <AccentPicker accent={accent} onAccent={onAccent} />
          <div className="flex items-center text-sm font-bold tabular-nums">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Zoom out"
              disabled={zoom <= 70}
              onClick={() => setZoom(zoom - 15)}
            >
              <ZoomOut />
            </Button>
            <output className="min-w-11 text-center">{zoom}%</output>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Zoom in"
              disabled={zoom >= 175}
              onClick={() => setZoom(zoom + 15)}
            >
              <ZoomIn />
            </Button>
          </div>
          {signedIn ? (
            <Button onClick={onUse}>Use template</Button>
          ) : (
            <Button asChild>
              <Link href={loginPath("/templates?" + selection)} prefetch={false}>
                Sign in to use
              </Link>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
