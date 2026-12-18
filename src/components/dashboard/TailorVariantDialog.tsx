"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createTailoredVariantAction } from "@/actions/resume";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
      onOpenChange(false);
      router.push(`/resume/${result.id}`);
    } catch {
      toast.error("Could not create tailored variant. Try again.");
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent-ink" aria-hidden="true" />
            Tailor resume for a new job
          </DialogTitle>
          <DialogDescription>
            Clone your master resume with the target company and job description
            pre-loaded in the editor.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Company name"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. CloudVault Systems"
          />

          <Input
            label="Target role"
            required
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Senior Full-Stack Engineer"
          />

          <Textarea
            id="tailor-jd-input"
            label="Job description"
            rows={8}
            showCount
            maxCount={50_000} maxLength={50_000}
            className="h-44 max-h-52 sm:h-52"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job posting text so Gemini can compare keywords and rewrite weak bullets..."
          />

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={isCreating}>
              {isCreating ? "Creating..." : "Create & open editor"}
              {!isCreating && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
