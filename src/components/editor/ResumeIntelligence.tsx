"use client";
import { useMemo, useRef, useState } from "react";
import { History, Sparkles, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { proposeTailoringAction } from "@/actions/ai";
import {
  commitResumeVersionAction,
  listResumeVersionsAction,
  previewResumeVersionAction,
  type VersionCommand,
} from "@/actions/versions";
import {
  applyEdits,
  rulesReport,
  versionDifferences,
  type ResumeSnapshot,
  type TailorEdit,
} from "@/lib/tailoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { AiFeedback } from "@/components/shared/AiFeedback";

type Version = { id: string; label: string; score: number; createdAt: string };
type Props = {
  resumeId: string;
  updatedAt: string;
  current: ResumeSnapshot;
  saved: boolean;
  onCommit: (next: ResumeSnapshot, updatedAt: string) => void;
  onNeedJob: () => void;
};

function Delta({ value }: { value: number }) {
  return (
    <span
      className={
        value > 0 ? "text-signal" : value < 0 ? "text-danger" : "text-ink-muted"
      }
    >
      {value > 0 ? "+" : ""}
      {value} {Math.abs(value) === 1 ? "point" : "points"}
    </span>
  );
}

function Comparison({
  before,
  after,
  jd,
}: {
  before: ResumeSnapshot;
  after: ResumeSnapshot;
  jd: string;
}) {
  const a = useMemo(() => rulesReport(before.data, jd), [before.data, jd]);
  const b = useMemo(() => rulesReport(after.data, jd), [after.data, jd]);
  return (
    <div className="space-y-3 rounded-lg border border-hairline bg-canvas p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <span className="uppercase tracking-wider text-ink-muted">
          Rules-based ATS
        </span>
        <span aria-live="polite">
          <Delta value={b.score - a.score} />
        </span>
      </div>
      <div className="flex items-center gap-4">
        {[a, b].map((value, i) => (
          <div key={i} className="flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xs">{i === 0 ? "Before" : "After"}</span>
              <strong className="font-mono text-xl">{value.score}</strong>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-hairline">
              <div
                className={
                  i === 0 ? "h-full bg-ink-muted" : "h-full bg-accent-ink"
                }
                style={{ width: value.score + "%" }}
              />
            </div>
          </div>
        ))}
      </div>
      {(["keywordScore", "impactScore", "formattingScore"] as const).map(
        (key, i) => (
          <div key={key} className="flex items-center justify-between text-xs">
            <span>{["Keyword match", "Impact", "Formatting"][i]}</span>
            <span className="flex items-center gap-2 font-mono">
              {a[key]} <ArrowRight size={12} /> {b[key]}
            </span>
          </div>
        )
      )}
      <p className="text-xs leading-relaxed text-ink-muted">
        Both scores use the same rules{" "}
        {jd.trim() ? "and target job" : "without a target job"}. AI ratings are
        excluded so you can isolate the effect of your edits.
      </p>
    </div>
  );
}

export function ResumeIntelligence({
  resumeId,
  updatedAt,
  current,
  saved,
  onCommit,
  onNeedJob,
}: Props) {
  const [mode, setMode] = useState<"tailor" | "history" | null>(null);
  const [baseline, setBaseline] = useState(current);
  const [edits, setEdits] = useState<TailorEdit[]>([]);
  const [approved, setApproved] = useState<string[]>([]);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState<"loading" | "saving" | null>(null);
  const [error, setError] = useState("");
  const [label, setLabel] = useState("");
  const [versions, setVersions] = useState<Version[]>([]);
  const [preview, setPreview] = useState<{
    snapshot: ResumeSnapshot;
    version: Version;
  } | null>(null);
  const request = useRef(0);
  const [source, setSource] = useState(current);
  const stale = current !== source;
  const proposed = useMemo(
    () => ({
      ...source,
      data: applyEdits(
        source.data,
        edits.filter((e) => approved.includes(e.id))
      ),
    }),
    [source, edits, approved]
  );
  const differences = useMemo(
    () => (preview ? versionDifferences(source, preview.snapshot) : []),
    [source, preview]
  );
  const scores = useMemo(
    () => [
      rulesReport(baseline.data, current.jobDescription).score,
      rulesReport(current.data, current.jobDescription).score,
    ],
    [baseline.data, current.data, current.jobDescription]
  );

  function close() {
    request.current++;
    setMode(null);
    setBusy(null);
    setError("");
    setPreview(null);
    setEdits([]);
    setLabel("");
    setApproved([]);
    setOffline(false);
  }
  async function load(work: (id: number) => Promise<void>) {
    const id = ++request.current;
    setBusy("loading");
    setError("");
    try {
      await work(id);
    } catch {
      if (id === request.current)
        setError("Unable to load this review. Please try again.");
    } finally {
      if (id === request.current) setBusy(null);
    }
  }
  function open(mode: "tailor" | "history") {
    if (mode === "tailor" && current.jobDescription.trim().length < 10) {
      onNeedJob();
      return;
    }
    toast.dismiss("resume-version");
    setSource(current);
    setMode(mode);
    setVersions([]);
    void load(async (id) => {
      if (mode === "history") {
        const result = await listResumeVersionsAction(resumeId);
        if (id !== request.current) return;
        if (!result.ok) return setError(result.error);
        setVersions(result.versions);
      } else {
        const result = await proposeTailoringAction({
          resumeData: current.data,
          jobDescription: current.jobDescription,
        });
        if (id !== request.current) return;
        if (!result.ok) return setError(result.error);
        setEdits(result.edits);
        setOffline(result.offline);
      }
    });
  }
  async function commit(task: VersionCommand) {
    if (busy || !saved || stale) return;
    setBusy("saving");
    setError("");
    try {
      const result = await commitResumeVersionAction(resumeId, updatedAt, task);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (task.kind !== "save") {
        setBaseline(current);
        onCommit(result.snapshot, result.updatedAt);
      }
      toast.success(
        task.kind === "save"
          ? "Version saved"
          : task.kind === "restore"
            ? "Version restored"
            : "Approved edits applied",
        { id: "resume-version" }
      );
      close();
    } catch {
      setError(
        "Could not confirm the save. Check your connection and reload before retrying."
      );
    } finally {
      setBusy(null);
    }
  }
  const loading = busy === "loading";
  const saving = busy === "saving";
  return (
    <section
      className="mb-4 rounded-xl border border-hairline bg-surface p-4 shadow-e0"
      aria-label="Resume intelligence"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          ATS · Rules only
        </span>
        <Button variant="ghost" size="sm" onClick={() => open("history")}>
          <History />
          Version history
        </Button>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-xl font-semibold">
            <span aria-label="Before">{scores[0]}</span>
            <ArrowRight size={15} className="text-ink-muted" />
            <span aria-label="After">{scores[1]}</span>
          </div>
          <p className="text-xs text-ink-muted">
            Before → After · <Delta value={scores[1] - scores[0]} />
          </p>
        </div>
        <Button variant="accent" onClick={() => open("tailor")}>
          <Sparkles />
          Tailor to job
        </Button>
      </div>
      <p className="mt-3 text-xs leading-5 text-ink-muted">
        {current.jobDescription.trim().length < 10
          ? "Add a target job in AI Match to tailor this resume."
          : "Compare edits against the same job. Review every change before applying."}
      </p>
      <Dialog
        open={!!mode}
        onOpenChange={(v) => {
          if (!v && !saving) close();
        }}
      >
        <DialogContent
          showCloseButton={!saving}
          className="max-h-[92dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-2xl"
        >
          <div className="space-y-1 pr-7">
            <DialogTitle>
              {mode === "tailor"
                ? "Review tailored changes"
                : preview
                  ? "Compare saved version"
                  : "Version history"}
            </DialogTitle>
            <DialogDescription>
              {mode === "tailor"
                ? "Select the edits you want to keep. Verify all claims before applying."
                : preview
                  ? "Review the changes below. Restoring also replaces your job description and layout."
                  : "Save a named version or compare an earlier copy. We keep the latest 20 versions of this resume."}
            </DialogDescription>
          </div>
          <div className="min-h-0 space-y-3 overflow-y-auto pr-1 [overflow-wrap:anywhere]">
            {loading ? (
              <p role="status" className="py-8 text-center text-ink-muted">
                {mode === "tailor"
                  ? "Preparing your suggestions…"
                  : "Loading versions…"}
              </p>
            ) : mode === "tailor" ? (
              <>
                <Comparison
                  before={source}
                  after={proposed}
                  jd={source.jobDescription}
                />
                {offline && (
                  <p className="text-xs text-warn">
                    AI is unavailable. Only rule-based edits are shown.
                  </p>
                )}
                {!edits.length && !error && (
                  <p>
                    No supported changes found. Try a more detailed job
                    description.
                  </p>
                )}
                {!!edits.length && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setApproved(
                        approved.length === edits.length
                          ? []
                          : edits.map((e) => e.id)
                      )
                    }
                  >
                    {approved.length === edits.length
                      ? "Clear selection"
                      : "Select all changes"}
                  </Button>
                )}
                {edits.map((edit) => (
                  <label
                    key={edit.id}
                    className="block cursor-pointer space-y-2 rounded-lg border border-hairline p-3 has-checked:border-accent-ink"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input
                        type="checkbox"
                        className="size-4 shrink-0"
                        checked={approved.includes(edit.id)}
                        disabled={saving}
                        onChange={(e) =>
                          setApproved(
                            e.target.checked
                              ? [...approved, edit.id]
                              : approved.filter((id) => id !== edit.id)
                          )
                        }
                      />
                      {edit.label}
                    </span>
                    <WordDiffView before={edit.before} after={edit.after} />
                    <span className="block text-xs text-ink-muted">
                      {edit.reason}
                    </span>
                  </label>
                ))}
                <AiFeedback area="Resume tailoring" />
              </>
            ) : preview ? (
              <>
                <p className="font-semibold">{preview.version.label}</p>
                <Comparison
                  before={source}
                  after={preview.snapshot}
                  jd={preview.snapshot.jobDescription}
                />
                {source.jobDescription !== preview.snapshot.jobDescription && (
                  <p className="text-xs">
                    The comparison uses the saved version’s job description for
                    both scores.
                  </p>
                )}
                {!differences.length && (
                  <p>This version matches the current resume.</p>
                )}
                {differences.map((diff) => (
                  <div key={diff.label}>
                    <p className="mb-1 font-semibold">{diff.label}</p>
                    <WordDiffView before={diff.before} after={diff.after} />
                  </div>
                ))}
              </>
            ) : (
              <>
                <Input
                  label="Version name"
                  placeholder="e.g. Before frontend application"
                  value={label}
                  maxLength={72}
                  onChange={(e) => setLabel(e.target.value)}
                />
                <Button
                  disabled={!label.trim() || !saved || saving || stale}
                  onClick={() => commit({ kind: "save", label })}
                >
                  Save version
                </Button>
                {!versions.length && !error && (
                  <p className="py-4 text-sm text-ink-muted">
                    No saved versions yet. Tailoring and restoring automatically
                    save a copy first.
                  </p>
                )}
                {versions.map((v) => (
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-hairline p-3 text-left hover:bg-surface-subtle"
                    key={v.id}
                    disabled={saving}
                    onClick={() =>
                      load(async (id) => {
                        const result = await previewResumeVersionAction(
                          resumeId,
                          v.id
                        );
                        if (id !== request.current) return;
                        if (!result.ok) return setError(result.error);
                        setPreview({ snapshot: result.snapshot, version: v });
                      })
                    }
                  >
                    <span className="min-w-0">
                      <strong>{v.label}</strong>
                      <span className="block text-xs text-ink-muted">
                        {new Date(v.createdAt).toLocaleString()} · Rules{" "}
                        {v.score}/100
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-accent-ink">
                      Compare
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
          <div className="space-y-2">
            {(error || stale || !saved) && (
              <p role="alert" className="text-xs text-danger">
                {error ||
                  (stale
                    ? "Resume changed. Close and reopen this review."
                    : "Waiting for your latest edits to save.")}
              </p>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                disabled={saving}
                onClick={() => (preview ? setPreview(null) : close())}
              >
                {preview ? "Back to versions" : "Cancel"}
              </Button>
              {mode === "tailor" && (
                <Button
                  variant="accent"
                  loading={saving}
                  disabled={!saved || stale || loading || !approved.length}
                  onClick={() =>
                    commit({ kind: "tailor", data: proposed.data })
                  }
                >
                  <Check />
                  Apply selected ({approved.length})
                </Button>
              )}
              {preview && (
                <Button
                  variant="accent"
                  loading={saving}
                  disabled={!saved || stale || !differences.length}
                  onClick={() =>
                    commit({ kind: "restore", versionId: preview.version.id })
                  }
                >
                  Restore this version
                </Button>
              )}
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
