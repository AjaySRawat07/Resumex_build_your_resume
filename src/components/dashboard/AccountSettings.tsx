"use client";

import { useState } from "react";
import { useClerk, useReverification } from "@clerk/nextjs";
import { Settings, Trash2 } from "lucide-react";
import { AccountPreferences } from "./AccountPreferences";
import { deleteAccountAction } from "@/actions/account";
import { clearDraft } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { TaskDialog } from "@/components/ui/task-dialog";

export function AccountSettings() {
  const [screen, setScreen] = useState<"settings" | "delete" | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const remove = useReverification(deleteAccountAction);
  const { user, signOut, openUserProfile } = useClerk();

  async function confirm() {
    if (busy || confirmation !== "DELETE") return;
    setBusy(true);
    setError("");
    setScreen(null);
    try {
      const result = await remove(confirmation);
      if (!result?.ok) {
        setError(result?.error || "Verification cancelled.");
        setScreen("delete");
        return;
      }
      clearDraft();
      await signOut().catch(() => undefined);
      window.location.replace("/");
    } catch {
      setError("Unable to confirm deletion. Check your account and try again.");
      setScreen("delete");
    } finally {
      setBusy(false);
      setConfirmation("");
    }
  }

  function close() {
    setConfirmation("");
    setError("");
    setScreen(null);
  }

  return (
    <Dialog
      open={screen !== null}
      onOpenChange={(value) => (value ? setScreen("settings") : close())}
    >
      <DialogTrigger asChild>
        <Button
          disabled={busy}
          variant="ghost"
          aria-label="Account settings"
          className="min-w-11 px-3 text-ink-muted"
        >
          <Settings />
          <span className="hidden md:inline">{busy ? "Deleting…" : "Settings"}</span>
        </Button>
      </DialogTrigger>
      {screen === "delete" ? (
        <TaskDialog
          icon={Trash2}
          danger
          title="Delete account?"
          description="Your account, resumes, shared links, archived scans and AI usage records will be permanently deleted. Download any files you need first."
          footer={
            <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:justify-end">
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button
                disabled={confirmation !== "DELETE" || busy}
                variant="destructive"
                onClick={confirm}
              >
                Delete account
              </Button>
            </div>
          }
        >
          {error && <Notice error>{error}</Notice>}
          <Input
            autoFocus
            label="Type DELETE to confirm"
            autoComplete="off"
            autoCapitalize="characters"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </TaskDialog>
      ) : (
        <TaskDialog
          icon={Settings}
          title="Account settings"
          footer={
            <Button
              variant="ghost"
              className="w-full text-danger hover:bg-danger-tint"
              onClick={() => setScreen("delete")}
            >
              <Trash2 /> Delete account
            </Button>
          }
        >
          <AccountPreferences
            name={user?.fullName}
            email={user?.primaryEmailAddress?.emailAddress}
            onProfile={() => {
              close();
              openUserProfile();
            }}
          />
        </TaskDialog>
      )}
    </Dialog>
  );
}
