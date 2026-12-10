"use client";

import { useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AtsBadge } from "@/components/shared/AtsBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { ScoreRing } from "@/components/shared/ScoreRing";

const COLOR_TOKENS = [
  {
    name: "Archival Paper",
    token: "--canvas",
    hex: "#F6F4EF",
    role: "App background canvas",
    swatchClass: "bg-canvas",
  },
  {
    name: "Bond Sheet",
    token: "--surface",
    hex: "#FFFFFF",
    role: "Cards, editor sheets, and white A4 paper",
    swatchClass: "bg-surface",
  },
  {
    name: "Carbon Ink",
    token: "--ink",
    hex: "#121417",
    role: "Primary ink & high-authority actions",
    swatchClass: "bg-ink",
  },
  {
    name: "Graphite Ink",
    token: "--ink-muted",
    hex: "#4E5561",
    role: "Secondary prose & form labels (6.5:1+ AA)",
    swatchClass: "bg-ink-muted",
  },
  {
    name: "Editorial Cobalt",
    token: "--accent-ink",
    hex: "#1E40AF",
    role: "Focus rings, active tabs, links, AI triggers",
    swatchClass: "bg-accent-ink",
  },
  {
    name: "ATS Signal Green",
    token: "--signal",
    hex: "#047857",
    role: "ATS pass scores & accepted rewrite diffs",
    swatchClass: "bg-signal",
  },
] as const;

const ELEVATIONS = [
  {
    level: "Level 0",
    token: "shadow-e0",
    note: "Hairline-ruled ledgers & recessed surfaces",
    className: "shadow-e0",
  },
  {
    level: "Level 1",
    token: "shadow-e1",
    note: "Standard cards & template grid tiles",
    className: "shadow-e1",
  },
  {
    level: "Level 2",
    token: "shadow-e2",
    note: "Hover cards & workbench panels",
    className: "shadow-e2",
  },
  {
    level: "Level 3",
    token: "shadow-e3",
    note: "Floating controls, popovers & toasts",
    className: "shadow-e3",
  },
  {
    level: "Level 4",
    token: "shadow-e4",
    note: "Hero A4 specimen & modal dialogs",
    className: "shadow-e4",
  },
] as const;

const RADII = [
  { name: "xs · 4px", note: "Badges & keyword tags", className: "rounded-[var(--radius-xs)]" },
  { name: "sm · 6px", note: "Inputs & compact buttons", className: "rounded-sm" },
  { name: "md · 8px", note: "Buttons & tab triggers", className: "rounded-md" },
  { name: "lg · 12px", note: "Cards & editor panels", className: "rounded-lg" },
  { name: "xl · 16px", note: "Dialogs & hero stage", className: "rounded-xl" },
] as const;

export function DesignShowcaseClient() {
  const [roleValue, setRoleValue] = useState("Full-Stack AI Engineer");

  return (
    <main className="min-h-screen bg-canvas py-12 text-ink">
      <div className="mx-auto max-w-6xl space-y-14 px-4 sm:px-6">
        {/* Header */}
        <header className="space-y-2 border-b border-hairline pb-8">
          <p className="font-mono text-xs font-medium text-ink-muted">
            Internal reference · noindex
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Resumix design system
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-muted">
            Editorial typesetting tokens, five-level warm-ink elevation,
            hierarchical radii, and WCAG AA primitives across every interactive
            state.
          </p>
        </header>

        {/* 1. Colors */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Color palette
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_TOKENS.map((item) => (
              <div
                key={item.token}
                className="flex items-center gap-4 rounded-lg border border-hairline bg-surface p-4 shadow-e1"
              >
                <span
                  aria-hidden="true"
                  className={`h-12 w-12 shrink-0 rounded-md border border-hairline ${item.swatchClass}`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">
                      {item.name}
                    </h3>
                    <span className="font-mono text-xs text-ink-muted">
                      {item.hex}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Typography */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Typography roles
          </h2>
          <Card elevation="1">
            <CardContent className="divide-y divide-hairline pt-5">
              <div className="pb-5">
                <p className="font-mono text-xs text-ink-muted">
                  Display · Newsreader 500/600
                </p>
                <p className="mt-1 font-display text-4xl font-semibold tracking-tight">
                  Build a resume that reads sharp to humans and parsers alike.
                </p>
              </div>
              <div className="py-5">
                <p className="font-mono text-xs text-ink-muted">
                  UI & Body · Plus Jakarta Sans 400–700
                </p>
                <p className="mt-1 max-w-2xl text-base leading-relaxed text-ink">
                  Plain, active interface copy keeps dense resume forms legible
                  from 360px phones up to wide multi-panel desktops.
                </p>
              </div>
              <div className="pt-5">
                <p className="font-mono text-xs text-ink-muted">
                  Data & Telemetry · JetBrains Mono (tabular-nums)
                </p>
                <p className="mt-1 font-mono text-sm tabular-nums text-ink">
                  ATS Match: 89/100 · 6/6 keywords · /r/rohan-deshmukh
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 3. Elevation & Radius */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Elevation scale (5 levels)
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ELEVATIONS.map((el) => (
                <div
                  key={el.token}
                  className={`rounded-lg border border-hairline bg-surface p-4 ${el.className}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{el.level}</h3>
                    <span className="font-mono text-xs text-ink-muted">
                      {el.token}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{el.note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Radius scale
            </h2>
            <div className="space-y-3">
              {RADII.map((rad) => (
                <div
                  key={rad.name}
                  className={`flex items-center justify-between border border-hairline bg-surface px-4 py-3 shadow-e0 ${rad.className}`}
                >
                  <span className="font-mono text-xs font-semibold text-ink">
                    {rad.name}
                  </span>
                  <span className="text-xs text-ink-muted">{rad.note}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Buttons & Badges */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Buttons & badges
          </h2>
          <Card elevation="1">
            <CardContent className="space-y-6 pt-5">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="default">Primary (Carbon Ink)</Button>
                <Button variant="accent">
                  <Sparkles className="h-4 w-4" />
                  Accent (Editorial Cobalt)
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Delete</Button>
                <Button variant="default" loading>
                  Saving draft
                </Button>
                <Button variant="outline" disabled>
                  Disabled
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-5">
                <Badge variant="default">Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="accent">Editorial Cobalt</Badge>
                <Badge variant="pass">ATS Pass</Badge>
                <Badge variant="warn">Needs metrics</Badge>
                <Badge variant="destructive">Missing keyword</Badge>
                <Badge variant="outline">Outline</Badge>
                <AtsBadge score={91} />
                <AtsBadge score={76} />
                <AtsBadge score={58} />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 5. Form Controls (Auto-linked labels, hints, errors, disabled) */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Form controls
          </h2>
          <Card elevation="1">
            <CardContent className="grid grid-cols-1 gap-5 pt-5 md:grid-cols-2">
              <Input
                label="Target role"
                value={roleValue}
                onChange={(e) => setRoleValue(e.target.value)}
                hint="Shown under your name on the resume header."
              />
              <Input
                label="Portfolio URL"
                defaultValue="http://insecure.example.com"
                error="Use an https:// URL so recruiter links stay secure."
              />
              <Input
                label="Disabled field"
                defaultValue="Synced from account"
                disabled
              />
              <Select
                label="Experience level"
                defaultValue="mid"
                options={[
                  { value: "entry", label: "0–1 years (Student / Fresher)" },
                  { value: "mid", label: "2–4 years (Mid-level)" },
                  { value: "senior", label: "5–8 years (Senior)" },
                  { value: "lead", label: "8+ years (Lead / Staff)" },
                ]}
              />
              <div className="md:col-span-2">
                <Textarea
                  label="Professional summary"
                  rows={3}
                  defaultValue="Full-Stack AI Engineer shipping reliable Next.js, TypeScript, FastAPI, and PostgreSQL web platforms."
                  hint="Aim for 2–3 concise sentences backed by measurable outcomes."
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 6. Tabs, Overlays, Tooltip, Toast, ScoreRing, Skeleton, EmptyState */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card elevation="1">
            <CardHeader>
              <CardTitle>Interactive overlays & tabs</CardTitle>
              <CardDescription>
                Dialogs, sheets, tabs, tooltips, and live toast feedback.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Tabs defaultValue="preview">
                <TabsList>
                  <TabsTrigger value="preview">Preview</TabsTrigger>
                  <TabsTrigger value="tokens">Tokens</TabsTrigger>
                  <TabsTrigger value="disabled" disabled>
                    Locked
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="preview" className="text-sm text-ink-muted">
                  Keyboard arrow keys move focus cleanly across tab triggers.
                </TabsContent>
                <TabsContent value="tokens" className="text-sm text-ink-muted">
                  Active indicators use Editorial Cobalt (`#1E40AF`) at 8.5:1
                  contrast on Bond Sheet white.
                </TabsContent>
              </Tabs>

              <div className="flex flex-wrap items-center gap-2.5">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      Open dialog
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Dialog elevation (Level 4)</DialogTitle>
                      <DialogDescription>
                        Uses warm-ink backdrop blur, tokenized surface borders,
                        and automatic Escape/focus management.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter showCloseButton />
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm">
                      Open sheet
                    </Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Inspector drawer</SheetTitle>
                      <SheetDescription>
                        Slide-over sheet for mobile navigation and AI panels.
                      </SheetDescription>
                    </SheetHeader>
                  </SheetContent>
                </Sheet>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="secondary" size="sm">
                      Hover tooltip
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Keyboard-focusable tooltip hint
                  </TooltipContent>
                </Tooltip>

                <Button
                  variant="accent"
                  size="sm"
                  onClick={() =>
                    toast.success("Draft saved", {
                      description: "All changes synced using Level 3 toast.",
                    })
                  }
                >
                  Trigger toast
                </Button>
              </div>
            </CardContent>
            <CardFooter className="text-xs text-ink-muted">
              Press Tab to inspect every focus-visible Cobalt ring.
            </CardFooter>
          </Card>

          <Card elevation="1">
            <CardHeader>
              <CardTitle>ScoreRing & loading states</CardTitle>
              <CardDescription>
                Honest unscored fallback, AA-compliant semantic arcs, and
                reduced-motion skeletons.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-6">
                <ScoreRing score={null} size="lg" />
                <ScoreRing score={89} label="Strong match" size="lg" />
                <div className="flex flex-col gap-2">
                  <ScoreRing score={null} size="sm" />
                  <ScoreRing score={89} size="sm" />
                  <ScoreRing score={74} size="sm" />
                </div>
              </div>

              <div className="space-y-2 border-t border-hairline pt-4">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 7. EmptyState */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Empty state
          </h2>
          <EmptyState
            icon={FileText}
            title="No tailored variants yet"
            description="Clone your master resume for a specific job description to compare keywords and rewrite weak bullets."
            action={<Button variant="accent">Create first variant</Button>}
          />
        </section>
      </div>
    </main>
  );
}
