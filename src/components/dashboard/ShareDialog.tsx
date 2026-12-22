"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Link2, Link2Off, LockKeyhole } from "lucide-react";
import { togglePublicShareAction, type SerializedResumeRecord } from "@/actions/resume";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { TaskDialog } from "@/components/ui/task-dialog";

interface Props {
  resume: SerializedResumeRecord;
  onUpdate: (resume: SerializedResumeRecord) => void;
  onClose: () => void;
  restoreFocus: () => void;
}

export function ShareDialog({ resume, onUpdate, onClose, restoreFocus }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const url = resume.isPublic && resume.slug ? location.origin + "/r/" + resume.slug : "";

  async function toggle() {
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const result = await togglePublicShareAction(resume.id, !resume.isPublic);
      if (!result.ok) return setError(result.error);
      onUpdate({ ...resume, isPublic: result.isPublic, slug: result.slug });
    } catch {
      setError("Couldn’t update sharing. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    setError("");
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError("Select and copy the link above.");
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <TaskDialog
        icon={Link2}
        title="Share resume"
        description={resume.title || "Main resume"}
        busy={busy}
        restoreFocus={restoreFocus}
      >
        <div className="space-y-2">
          <p role="status" className="flex items-center gap-2 font-bold">
            {url ? (
              <>
                <Check className="text-signal" size={18} /> Link active
              </>
            ) : (
              <>
                <LockKeyhole size={17} /> Private
              </>
            )}
          </p>
          <p className="leading-relaxed text-ink-muted">
            {url
              ? "Anyone with this link can sign in to view and download the latest saved resume."
              : "Anyone with the link will need to sign in to view and download your resume."}
          </p>
        </div>
        {url && (
          <div className="flex gap-2">
            <input
              aria-label="Resume link"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
              className="min-w-0 flex-1 rounded-xl border bg-canvas px-3 text-base"
            />
            <Button asChild variant="outline" size="icon">
              <Link
                href={url}
                target="_blank"
                rel="noopener"
                aria-label="Open shared resume in a new tab"
              >
                <ExternalLink />
              </Link>
            </Button>
          </div>
        )}
        {error && <Notice error>{error}</Notice>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button loading={busy} variant={url ? "outline" : "default"} onClick={toggle}>
            {!busy && (url ? <Link2Off /> : <Link2 />)}
            {url ? "Turn off sharing" : "Enable shared link"}
          </Button>
          {url && (
            <Button disabled={busy} onClick={copyLink} aria-live="polite">
              {copied ? (
                <>
                  <Check /> Copied
                </>
              ) : (
                <>
                  <Copy /> Copy link
                </>
              )}
            </Button>
          )}
        </div>
      </TaskDialog>
    </Dialog>
  );
}
