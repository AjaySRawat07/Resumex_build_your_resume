"use client";

import Link from "next/link";
import { ChevronRight, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { Button } from "@/components/ui/button";
import { SegmentPicker } from "@/components/ui/segment-picker";

interface Props {
  name?: string | null;
  email?: string;
  onProfile: () => void;
}

export function AccountPreferences({ name, email, onProfile }: Props) {
  const { theme, setTheme } = useTheme();
  return (
    <>
      <Button
        variant="outline"
        className="h-auto min-w-0 justify-start gap-3 px-3 py-3 text-left whitespace-normal"
        onClick={onProfile}
      >
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-tint text-base text-accent-ink"
        >
          {name ? name.slice(0, 1).toUpperCase() : <UserRound className="size-5" />}
        </span>
        <span className="grid min-w-0 gap-1">
          <span className="truncate">{name || "Profile and sign-in"}</span>
          {email && (
            <span className="truncate text-xs font-medium text-ink-muted">{email}</span>
          )}
          {name && <span className="text-xs text-accent-ink">Profile and sign-in</span>}
        </span>
        <ChevronRight className="ml-auto text-ink-muted" />
      </Button>
      <div className="space-y-2">
        <h3 className="text-sm">Appearance</h3>
        <div className="max-sm:[&_svg]:hidden">
          <SegmentPicker
            label="Appearance"
            value={theme || "light"}
            onChange={setTheme}
            options={[
              { value: "light", label: "Light", icon: Sun },
              { value: "dark", label: "Dark", icon: Moon },
              { value: "system", label: "System", icon: Monitor },
            ]}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Link
          href="/pricing"
          className="flex min-h-11 items-center justify-between rounded-md font-bold hover:text-accent-ink"
        >
          Free preview <ChevronRight size={16} aria-hidden />
        </Link>
        <AiUsageMeter compact className="rounded-xl bg-accent-tint py-3" />
      </div>
      <div className="border-t border-hairline pt-2">
        <AiFeedback area="Other" />
      </div>
    </>
  );
}
