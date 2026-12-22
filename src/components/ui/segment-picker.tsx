import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

interface SegmentPickerProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string; icon?: LucideIcon }[];
}

export function SegmentPicker<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentPickerProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-1 rounded-xl bg-surface-subtle p-1"
    >
      {options.map(({ value: id, label: title, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={cn(
            "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[9px] text-sm font-bold transition-colors duration-150",
            id === value
              ? "bg-surface text-accent-ink shadow-e1 ring-1 ring-hairline"
              : "text-ink-muted hover:text-ink"
          )}
        >
          {Icon && <Icon size={18} aria-hidden />}
          {title}
        </button>
      ))}
    </div>
  );
}
