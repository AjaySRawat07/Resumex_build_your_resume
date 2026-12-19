"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  deleteResumeAction,
  type SerializedResumeRecord,
} from "@/actions/resume";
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
      toast.success(master ? "Deleted master resume" : "Deleted tailored variant");
      onClose();
    } catch {
      toast.error("Could not delete resume. Try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const label =
    variant?.companyName && variant?.targetRole
      ? `${variant.companyName} — ${variant.targetRole}`
      : variant?.title;

  return (
    <Dialog
      open={Boolean(variant)}
      onOpenChange={(open) => {
        if (!open && !isDeleting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{master ? "Delete master resume?" : "Delete tailored variant?"}</DialogTitle>
          <DialogDescription>
            This permanently removes{" "}
            <span className="font-semibold text-ink">{label}</span> from your
            hub and disables its public link. {master ? "Your other resumes stay saved. The most recent becomes your master." : "Your master resume remains untouched."} Separately archived scans remain until account deletion.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={isDeleting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={isDeleting}
            onClick={handleConfirm}
          >
            {isDeleting ? "Deleting..." : master ? "Delete master" : "Delete variant"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
