import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Link2, LockKeyhole, Mail, Trash2 } from "lucide-react";
import type { SerializedResumeRecord as Resume } from "@/actions/resume";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Waves } from "@/components/shared/Waves";
import { ActionMenu, MenuAction } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ShareDialog } from "./ShareDialog";

function updated(iso: string) {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

interface Props {
  resume: Resume;
  onDelete: () => void;
  onCover?: () => void;
  onShareChange?: (resume: Resume) => void;
}

export function ResumeCard({ resume, onDelete, onCover, onShareChange }: Props) {
  const main = !!onShareChange;
  const trigger = useRef<HTMLButtonElement>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const { id, content, templateId, accentColor, designConfig, updatedAt, slug, isPublic } =
    resume;
  const title = resume.title || content.personalInfo.fullName || "Untitled resume";
  const href = `/resume/${id}`;
  const role = resume.targetRole || content.personalInfo.role;
  const pdf = { templateId, accentColor, designConfig, data: content };
  return (
    <article
      className={`relative overflow-hidden rounded-[18px] border border-hairline bg-surface shadow-e1 ${main ? "sm:grid sm:grid-cols-[clamp(180px,21vw,240px)_1fr]" : ""}`}
    >
      <div
        className={`relative overflow-hidden bg-[#234ced] ${main ? "h-[150px] sm:h-full sm:min-h-[248px]" : "h-32"}`}
      >
        <Waves sparkle={false} />
        <div
          inert
          className={`a4-paper-sheet absolute top-5 left-1/2 w-[140px] -translate-x-1/2 -rotate-6 overflow-hidden rounded shadow-e3 ${main ? "sm:w-[71%]" : ""}`}
        >
          <ScaledTemplatePreview {...pdf} initialScale={0.18} lazy={!main} inertPreview />
        </div>
        <Link
          href={href}
          aria-label={`Open ${title}`}
          className="absolute inset-0 focus-visible:-outline-offset-4"
        />
      </div>
      <div className={`min-w-0 p-4 sm:p-5 ${main ? "sm:px-8 sm:py-6" : ""}`}>
        <div className="flex items-center justify-between">
          <span className="min-w-0 wrap-anywhere rounded-lg bg-accent-tint px-2.5 py-1.5 text-xs font-bold text-accent-ink">
            {main ? "Main resume" : resume.companyName || "Tailored copy"}
          </span>
          <ActionMenu triggerRef={trigger} label={`Actions for ${title}`}>
            {onShareChange && (
              <MenuAction icon={Link2} onSelect={() => setShareOpen(true)}>
                {isPublic ? "Manage shared link" : "Share resume"}
              </MenuAction>
            )}
            {onCover && (
              <MenuAction icon={Mail} onSelect={onCover}>
                Create cover letter
              </MenuAction>
            )}
            <MenuAction icon={Trash2} danger onSelect={onDelete}>
              Delete resume
            </MenuAction>
          </ActionMenu>
          {shareOpen && onShareChange && (
            <ShareDialog
              resume={resume}
              onUpdate={onShareChange}
              onClose={() => setShareOpen(false)}
              restoreFocus={() => trigger.current?.focus()}
            />
          )}
        </div>
        <h2
          className={`mt-2 wrap-anywhere ${main ? "text-[22px] sm:mt-4 sm:text-[28px]" : "text-lg"}`}
        >
          <Link
            className="flex min-h-11 items-center hover:text-accent-ink"
            href={href}
            title={title}
          >
            <span className="line-clamp-2">{title}</span>
          </Link>
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted sm:text-[13px]">
          {role && role !== title && <span className="wrap-anywhere">{role}</span>}
          {isPublic && slug ? (
            <Link
              href={`/r/${slug}`}
              className="inline-flex min-h-11 items-center text-accent-ink underline"
            >
              Shared · Sign-in required
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1">
              <LockKeyhole size={13} aria-hidden /> Private
            </span>
          )}
          <time dateTime={updatedAt} suppressHydrationWarning>
            Updated {updated(updatedAt)}
          </time>
          {!main && resume.atsScore !== null && <span>ATS {resume.atsScore}</span>}
        </div>
        <div className={`mt-4 flex gap-2.5 ${main ? "sm:mt-6" : ""}`}>
          <Button
            asChild
            variant={main ? "default" : "outline"}
            className="flex-1 px-2 min-[360px]:px-4 sm:flex-none sm:px-5"
          >
            <Link href={href}>
              {main ? "Continue editing" : "Edit copy"} <ArrowRight />
            </Link>
          </Button>
          <DownloadPdfButton
            {...pdf}
            label="PDF"
            variant="outline"
            size="default"
            className="grow sm:grow-0 sm:px-5"
          />
        </div>
      </div>
    </article>
  );
}
