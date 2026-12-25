"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ClipboardPaste, Copy, FileText, Layers, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Waves } from "@/components/shared/Waves";
import { ScoreDial } from "@/components/shared/ScoreDial";
import { AtsBadge } from "@/components/shared/AtsBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { SegmentPicker } from "@/components/ui/segment-picker";
import { Select } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskDialog } from "@/components/ui/task-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const colors = [
  "primary",
  "highlight",
  "navy",
  "accent-tint",
  "canvas",
  "surface",
  "ink",
  "ink-muted",
  "hairline",
  "signal",
  "warn",
  "danger",
];

async function copyColor(node: HTMLElement, token: string) {
  const value = getComputedStyle(node)
    .getPropertyValue("--" + token)
    .trim();
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`Copied ${value}`);
  } catch {
    toast.info(`--${token} · ${value}`);
  }
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="min-w-0 space-y-5 p-4 sm:p-6">
      <h2 className="text-xl">{title}</h2>
      {children}
    </Card>
  );
}

export function DesignShowcaseClient() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto grid w-[92%] max-w-[1100px] gap-5 py-7 sm:py-12">
      <header className="relative isolate overflow-hidden rounded-3xl bg-[#234ced] p-6 text-white shadow-e2 sm:p-10">
        <div className="absolute inset-y-0 right-0 -z-10 w-2/3">
          <Waves />
        </div>
        <h1 className="text-3xl sm:text-5xl">Resumix design system</h1>
      </header>
      <Panel title="Colour palette">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {colors.map((token) => (
            <button
              key={token}
              type="button"
              aria-label={`Copy ${token} colour`}
              onClick={(event) => void copyColor(event.currentTarget, token)}
              className="overflow-hidden rounded-xl border border-hairline text-left shadow-e1 hover:border-accent-ink"
            >
              <span
                className="block h-14 border-b border-hairline"
                style={{ backgroundColor: `var(--${token})` }}
              />
              <span className="flex items-center justify-between gap-1 p-2 font-mono text-xs">
                {token}
                <Copy size={14} aria-hidden className="text-ink-muted" />
              </span>
            </button>
          ))}
        </div>
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Typography">
          <p className="text-3xl font-bold tracking-[-0.028em]">Plus Jakarta Sans</p>
          <p className="text-base text-ink-muted">Body text · 16px</p>
          <p className="text-sm font-bold">Field labels · 14px</p>
          <p className="text-[13px] leading-5 text-ink-muted">Helper text · 13px</p>
          <p className="font-mono text-sm">JetBrains Mono · 0123456789</p>
        </Panel>
        <Panel title="Shadows and corners">
          <div className="flex flex-wrap gap-3">
            {["shadow-e0", "shadow-e1", "shadow-e2", "shadow-e3", "shadow-e4"].map(
              (token, i) => (
                <span
                  key={token}
                  className={`grid size-14 place-items-center rounded-xl border border-hairline bg-surface font-mono text-xs ${token}`}
                >
                  e{i}
                </span>
              )
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {[
              "rounded-xs",
              "rounded-sm",
              "rounded-md",
              "rounded-lg",
              "rounded-xl",
              "rounded-2xl",
            ].map((token) => (
              <span
                key={token}
                className={`grid size-12 place-items-center bg-accent-tint font-mono text-xs text-accent-ink ${token}`}
              >
                {token.slice(8)}
              </span>
            ))}
          </div>
        </Panel>
        <FormExamples />
        <Panel title="Feedback">
          <div className="flex items-center gap-4 rounded-2xl bg-[var(--navy)] p-4 text-white">
            <ScoreDial score={89} compact />
            <strong className="text-lg">Resume score</strong>
          </div>
          <div className="flex flex-wrap gap-2">
            {[91, 76, 58].map((score) => (
              <AtsBadge key={score} score={score} />
            ))}
          </div>
          <Notice>Review ready</Notice>
          <Notice error>Choose a PDF up to 5 MB.</Notice>
          <Disclosure title="Loading states">
            <div className="grid gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-12" />
            </div>
          </Disclosure>
        </Panel>
        <Panel title="Buttons and badges">
          <div className="flex flex-wrap gap-2">
            {(
              ["default", "accent", "secondary", "outline", "ghost", "destructive"] as const
            ).map((variant) => (
              <Button
                key={variant}
                variant={variant}
                className="capitalize"
                onClick={() => toast.success(`Button · ${variant}`)}
              >
                {variant}
              </Button>
            ))}
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                "default",
                "secondary",
                "accent",
                "pass",
                "warn",
                "destructive",
                "outline",
              ] as const
            ).map((variant) => (
              <Badge key={variant} variant={variant} className="capitalize">
                {variant}
              </Badge>
            ))}
          </div>
        </Panel>
        <OverlayExamples />
      </div>
      <EmptyState
        icon={FileText}
        title="No resumes yet"
        description="Choose a template to get started."
        action={
          <Button asChild>
            <Link href="/templates">Browse templates</Link>
          </Button>
        }
      />
    </main>
  );
}

function FormExamples() {
  const [mode, setMode] = useState("file");
  return (
    <Panel title="Form controls">
      <SegmentPicker
        label="Source"
        value={mode}
        onChange={setMode}
        options={[
          { value: "file", label: "PDF", icon: FileText },
          { value: "text", label: "Text", icon: ClipboardPaste },
        ]}
      />
      {mode === "file" ? (
        <Input label="Filename" defaultValue="Resume.pdf" disabled />
      ) : (
        <Textarea label="Resume text" rows={3} showCount />
      )}
      <Input
        label="Target role"
        defaultValue="Product designer"
        hint="Shown under your name."
      />
      <Select
        label="Experience level"
        options={["Entry", "Mid-level", "Senior"].map((label) => ({ label, value: label }))}
      />
      <Input
        label="Portfolio"
        defaultValue="example.com"
        error="Use a full https:// address."
      />
    </Panel>
  );
}

function OverlayExamples() {
  return (
    <Panel title="Tabs and overlays">
      <Tabs defaultValue="dialogs">
        <TabsList>
          <TabsTrigger value="dialogs">Dialogs</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
        </TabsList>
        <TabsContent value="dialogs" className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button>Open dialog</Button>
            </DialogTrigger>
            <TaskDialog icon={Layers} title="Preview dialog">
              <DialogClose asChild>
                <Button variant="outline">Done</Button>
              </DialogClose>
            </TaskDialog>
          </Dialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Open sheet</Button>
            </SheetTrigger>
            <SheetContent className="studio" aria-describedby={undefined}>
              <SheetHeader>
                <SheetTitle>Inspector</SheetTitle>
              </SheetHeader>
            </SheetContent>
          </Sheet>
        </TabsContent>
        <TabsContent value="messages" className="flex flex-wrap gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary">Tooltip</Button>
            </TooltipTrigger>
            <TooltipContent>Preview hint</TooltipContent>
          </Tooltip>
          <Button onClick={() => toast.success("Draft saved")}>
            <Sparkles /> Show toast
          </Button>
        </TabsContent>
      </Tabs>
    </Panel>
  );
}
