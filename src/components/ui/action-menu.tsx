"use client";

import type { ReactNode, Ref } from "react";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "./button";

export function ActionMenu({
  label,
  children,
  triggerRef,
}: {
  label: string;
  children: ReactNode;
  triggerRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button ref={triggerRef} variant="ghost" size="icon" aria-label={label}>
          <Ellipsis className="size-5" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={5}
          collisionPadding={10}
          className="studio z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-60 overflow-y-auto rounded-2xl border border-hairline bg-surface p-1.5 shadow-e3"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuAction({
  icon: Icon,
  children,
  onSelect,
  disabled,
  danger,
}: {
  icon: LucideIcon;
  children: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      disabled={disabled}
      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-semibold outline-none data-disabled:opacity-50 data-highlighted:bg-surface-subtle ${danger ? "text-danger" : "text-ink"}`}
    >
      <Icon size={17} aria-hidden /> {children}
    </DropdownMenu.Item>
  );
}
