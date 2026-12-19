"use client";
import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { sendFeedback } from "@/actions/feedback";
import { feedbackAreas } from "@/lib/feedback";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

type Topic = (typeof feedbackAreas)[number];

export function AiFeedback({ area }: { area: Topic }) {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<Topic>(area);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!busy) {
          setOpen(value);
          setError("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-ink-muted"
        >
          <Flag size={14} />
          Report an AI suggestion
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Report an AI suggestion</DialogTitle>
        <DialogDescription>
          Only the topic and your message are emailed to the Resumix team. Leave
          out names, contact details and other private information.
        </DialogDescription>
        <form
          className="grid gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            try {
              const result = await sendFeedback({ area: topic, message });
              if (result.error) return setError(result.error);
              setOpen(false);
              setMessage("");
              setTopic(area);
              toast.success("Thank you for reporting this suggestion.");
            } catch {
              setError("Unable to send feedback. Please retry.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="grid gap-2">
            Topic
            <select
              className="h-11 rounded-md border border-hairline bg-surface px-2"
              value={topic}
              onChange={(e) => setTopic(e.target.value as Topic)}
            >
              {feedbackAreas.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-2">
            What was incorrect?
            <Textarea
              required
              minLength={5}
              maxLength={2000}
              rows={5}
              placeholder="Describe the suggestion and what should change."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy || message.trim().length < 5}>
            {busy ? "Sending…" : "Send feedback"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
