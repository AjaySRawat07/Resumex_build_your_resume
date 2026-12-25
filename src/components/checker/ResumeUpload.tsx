import { useRef, useState } from "react";
import { ArrowUpFromLine, ArrowUpRight, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

type UploadProps = {
  file: File | null;
  onFile: (file: File | null) => void;
};

export function pdfError(file: File) {
  if (
    !file.type.toLowerCase().includes("pdf") &&
    !file.name.toLowerCase().endsWith(".pdf")
  )
    return "Only standard PDF (.pdf) files are accepted.";
  if (!file.size) return "This PDF is empty. Choose another file.";
  if (file.size > 5 * 1024 * 1024) return "Choose a PDF up to 5 MB.";
}

export function ResumeUpload({ file, onFile }: UploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const choose = () => input.current?.click();
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const [next] = event.dataTransfer.files;
        if (next) onFile(next);
      }}
      className={cn("mt-5 rounded-2xl", dragging && "ring-2 ring-accent-ink ring-offset-2")}
    >
      <input
        type="file"
        hidden
        ref={input}
        aria-label="Upload PDF resume"
        accept=".pdf,application/pdf,application/x-pdf"
        onChange={(event) => {
          const next = event.target.files?.[0];
          if (next) onFile(next);
          event.target.value = "";
        }}
      />
      {file ? (
        <div className="flex items-center gap-1 rounded-xl border border-accent-ink/30 bg-accent-tint px-3 py-[13px] sm:p-4">
          <button
            type="button"
            onClick={choose}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg text-left"
          >
            <FileText className="shrink-0 text-accent-ink" size={23} aria-hidden />
            <span className="min-w-0">
              <strong className="block truncate text-sm" title={file.name}>
                {file.name}
              </strong>
              <span className="text-xs text-ink-muted">
                {Math.ceil(file.size / 1024)} KB ·{" "}
                <span className="font-bold text-accent-ink">Replace PDF</span>
              </span>
            </span>
          </button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove PDF"
            onClick={() => onFile(null)}
          >
            <X />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={choose}
          className="pdf-drop group flex w-full flex-col items-center rounded-2xl border-2 border-dashed border-accent-ink/55 py-7 transition-colors hover:border-accent-ink"
        >
          <span
            aria-hidden
            className="relative mb-5 mt-2 grid h-[62px] w-[51px] place-items-center text-white"
          >
            <span className="absolute inset-0 -translate-x-3 -translate-y-1 -rotate-15 rounded-lg bg-[#c8d6ff]" />
            <span className="absolute inset-0 translate-x-3 -translate-y-1 rotate-15 rounded-lg bg-[#6488ff]" />
            <span className="absolute inset-0 grid -rotate-2 place-items-center rounded-lg bg-[#234ced] shadow-md transition-transform motion-safe:group-hover:-translate-y-1">
              <ArrowUpFromLine size={28} />
            </span>
          </span>
          <strong className="mb-4 hidden text-lg tracking-tight sm:block">
            Drop your resume here
          </strong>
          <span className="flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-bold text-primary-foreground shadow-e1 group-hover:bg-accent-ink-hover">
            Choose PDF <ArrowUpRight size={18} />
          </span>
          <span className="mt-3 text-[13px] font-semibold text-ink-muted">
            Selectable text · Up to 5 MB
          </span>
        </button>
      )}
    </div>
  );
}
