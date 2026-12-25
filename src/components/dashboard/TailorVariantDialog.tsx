"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createTailoredVariantAction } from "@/actions/resume";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TaskDialog } from "@/components/ui/task-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface TailorVariantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  masterResumeId: string | null;
}

export function TailorVariantDialog({
  open,
  onOpenChange,
  masterResumeId,
}: TailorVariantDialogProps) {
  const router = useRouter();
  const formId = useId();
  const [companyName, setCompanyName] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!masterResumeId || isCreating) return;

    const cleanCompany = companyName.trim();
    const cleanRole = targetRole.trim();
    if (!cleanCompany || !cleanRole) {
      toast.error("Enter both a company name and target role.");
      return;
    }

    setIsCreating(true);
    try {
      const result = await createTailoredVariantAction(masterResumeId, {
        companyName: cleanCompany,
        targetRole: cleanRole,
        jobDescription: jobDescription.trim(),
      });

      if (!result.ok) {
        toast.error("Could not create variant", { description: result.error });
        setIsCreating(false);
        return;
      }

      toast.success(`Created tailored resume for ${cleanCompany}`);
      setCompanyName("");
      setTargetRole("");
      setJobDescription("");
      setIsCreating(false);
      onOpenChange(false);
      router.push(`/resume/${result.id}`);
    } catch {
      toast.error("Could not create a tailored copy. Try again.");
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isCreating && onOpenChange(next)}>
      <TaskDialog
        icon={Sparkles}
        title="Tailor a copy"
        description="Your main resume stays unchanged."
        busy={isCreating}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              className="max-sm:px-2"
              onClick={() => onOpenChange(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              loading={isCreating}
              className="max-sm:grow max-sm:px-2 max-[380px]:text-xs"
            >
              {isCreating ? "Creating…" : "Create & open editor"}
              {!isCreating && <ArrowRight aria-hidden className="max-[380px]:hidden" />}
            </Button>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Company name"
            disabled={isCreating}
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Acme"
          />

          <Input
            label="Target role"
            disabled={isCreating}
            required
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Software Engineer"
          />

          <Textarea
            id="tailor-jd-input"
            label="Job description"
            disabled={isCreating}
            rows={5}
            showCount
            maxCount={50_000}
            maxLength={50_000}
            className="h-32 sm:h-40"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job posting (optional)"
          />
        </form>
      </TaskDialog>
    </Dialog>
  );
}
