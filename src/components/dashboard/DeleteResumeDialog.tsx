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
  variant: SerializedResumeRecord | null;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteResumeDialog({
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
      toast.success("Deleted tailored variant");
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
          <DialogTitle>Delete tailored variant?</DialogTitle>
          <DialogDescription>
            This permanently removes{" "}
            <span className="font-semibold text-ink">{label}</span> from your
            hub. Your master resume remains untouched.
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
            {isDeleting ? "Deleting..." : "Delete variant"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
