"use client";

import { useState } from "react";
import { toast } from "sonner";
import { deleteResumeAction, type SerializedResumeRecord } from "@/actions/resume";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DeleteResumeDialogProps {
  master?: boolean;
  variant: SerializedResumeRecord | null;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteResumeDialog({
  master,
  variant,
  onClose,
  onDeleted,
}: DeleteResumeDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    if (!variant || isDeleting) return;
    setIsDeleting(true);
    try {
      const result = await deleteResumeAction(variant.id);
      if (!result.ok) {
        toast.error("Delete failed", { description: result.error });
        setIsDeleting(false);
        return;
      }

      onDeleted(variant.id);
      toast.success(master ? "Deleted main resume" : "Deleted tailored copy");
      onClose();
    } catch {
      toast.error("Could not delete resume. Try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const label = variant?.title || variant?.content.personalInfo.fullName || "Untitled resume";

  return (
    <Dialog
      open={Boolean(variant)}
      onOpenChange={(open) => {
        if (!open && !isDeleting) onClose();
      }}
    >
      <DialogContent className="studio max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{master ? "Delete main resume?" : "Delete tailored copy?"}</DialogTitle>
          <DialogDescription>
            This permanently deletes <strong className="wrap-anywhere text-ink">{label}</strong>{" "}
            and disables its shared link.{" "}
            {master
              ? "If you have other resumes, the most recent becomes your main resume."
              : "Your main resume stays unchanged."}{" "}
            Archived scans stay until you delete your account.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={isDeleting} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" loading={isDeleting} onClick={handleConfirm}>
            {isDeleting ? "Deleting..." : master ? "Delete main resume" : "Delete copy"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
