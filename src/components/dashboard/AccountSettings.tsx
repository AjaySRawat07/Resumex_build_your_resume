"use client";

import { useState } from "react";
import { useClerk, useReverification } from "@clerk/nextjs";
import { Settings } from "lucide-react";
import { deleteAccountAction } from "@/actions/account";
import { clearDraft } from "@/lib/access";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function AccountSettings() {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const remove = useReverification(deleteAccountAction);
  const { signOut } = useClerk();

  async function confirm() {
    if (busy || confirmation !== "DELETE") return;
    setBusy(true);
    setError("");
    setOpen(false);
    try {
      const result = await remove(confirmation);
      if (!result?.ok) {
        setError(result?.error || "Verification cancelled.");
        setOpen(true);
        return;
      }
      clearDraft();
      await signOut().catch(() => undefined);
      window.location.replace("/");
    } catch {
      setError("Unable to confirm deletion. Check your account and try again.");
      setOpen(true);
    } finally {
      setBusy(false);
      setConfirmation("");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setError("");
        setConfirmation("");
        setOpen(value);
      }}
    >
      <DialogTrigger asChild>
        <Button
          disabled={busy}
          variant="ghost"
          aria-label="Account settings"
          className="text-ink-muted"
        >
          <Settings size={16} />
          <span className="hidden md:inline">
            {busy ? "Deleting…" : "Settings"}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>Account settings</DialogTitle>
        <DialogDescription>
          Use your profile menu to manage sign-in and profile details.
        </DialogDescription>
        <div className="grid gap-3 border-t border-hairline pt-4">
          <h3 className="font-semibold text-danger">
            Delete account permanently
          </h3>
          <p>
            This removes your sign-in, resumes, public links, archived scans and
            AI usage records. You cannot undo this. Download any copies you need
            first.
          </p>
          <label className="grid gap-2">
            Type DELETE to confirm
            <Input
              autoComplete="off"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
          <Button
            disabled={confirmation !== "DELETE" || busy}
            variant="destructive"
            onClick={confirm}
          >
            Delete account
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
