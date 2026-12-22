"use client";

import { useEffect, useRef, useId, useState, type FormEvent } from "react";
import { Check, Flag, Send } from "lucide-react";
import { sendFeedback } from "@/actions/feedback";
import { feedbackAreas } from "@/lib/feedback";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { Select } from "@/components/ui/select";
import { TaskDialog } from "@/components/ui/task-dialog";
import { Textarea } from "@/components/ui/textarea";

type Topic = (typeof feedbackAreas)[number];

export function AiFeedback({ area }: { area: Topic }) {
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<Topic>(area);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"editing" | "sending" | "sent">("editing");
  const errorRef = useRef<HTMLDivElement>(null);
  const busy = status === "sending";
  const valid = message.trim().length >= 5;

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [error]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || busy) return;
    setStatus("sending");
    setError("");
    try {
      const result = await sendFeedback({ area: topic, message: message.trim() });
      if (result.error) {
        setError(result.error);
        setStatus("editing");
        return;
      }
      setStatus("sent");
      setMessage("");
    } catch {
      setError("Couldn’t send feedback. Check your connection and try again.");
      setStatus("editing");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (next && !message) setTopic(area);
        if (next) setStatus("editing");
        setOpen(next);
        setError("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-ink-muted">
          <Flag /> Report an AI suggestion
        </Button>
      </DialogTrigger>
      {status === "sent" ? (
        <TaskDialog icon={Check} title="Feedback sent">
          <p role="status">Thanks for helping us improve AI suggestions.</p>
          <DialogClose asChild>
            <Button autoFocus>Done</Button>
          </DialogClose>
        </TaskDialog>
      ) : (
        <TaskDialog
          icon={Flag}
          title="AI feedback"
          busy={busy}
          footer={
            <Button
              className="w-full"
              type="submit"
              form={formId}
              size="lg"
              disabled={!valid}
              loading={busy}
            >
              {!busy && <Send />} {busy ? "Sending…" : "Send feedback"}
            </Button>
          }
        >
          <form id={formId} className="grid min-w-0 gap-4" onSubmit={submit}>
            <Select
              label="Topic"
              className="h-12 rounded-xl border-[var(--field-edge)]"
              value={topic}
              disabled={busy}
              onChange={(event) => setTopic(event.target.value as Topic)}
            >
              {feedbackAreas.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </Select>
            <Textarea
              label="What was incorrect?"
              required
              minLength={5}
              maxLength={2000}
              showCount
              maxCount={2000}
              rows={4}
              placeholder="Describe the suggestion and what should change."
              hint={!valid ? "At least 5 characters" : undefined}
              wrapperClassName="[&>div]:flex-wrap [&>div]:gap-y-1"
              disabled={busy}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
            <p className="text-xs leading-relaxed text-ink-muted">
              Only the topic and message are sent. Leave out personal details.
            </p>
            {error && (
              <div ref={errorRef}>
                <Notice error>{error}</Notice>
              </div>
            )}
          </form>
        </TaskDialog>
      )}
    </Dialog>
  );
}
