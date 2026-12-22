import { Check } from "lucide-react";
import { cn } from "cn";
import type { Choice } from "@/config/onboarding";

type Props<T extends string> = {
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function SetupChoices<T extends string>({ choices, value, onChange }: Props<T>) {
  return (
    <div className="grid gap-3 max-[360px]:gap-2 sm:grid-cols-2 sm:gap-4">
      {choices.map(({ id, title, subtitle, icon: Icon }, index) => {
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={active}
            className={cn(
              "flex items-center gap-3 rounded-2xl border p-3.5 max-[360px]:p-2 text-left transition-colors duration-150 sm:min-h-28 sm:px-5",
              active
                ? "border-[#234ced] bg-[#234ced] text-white shadow-[0_6px_16px_#234ced30]"
                : "border-hairline bg-surface shadow-e1 hover:border-accent-ink"
            )}
          >
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-xl sm:size-12",
                active ? "bg-white/15" : "bg-accent-tint text-accent-ink"
              )}
            >
              {Icon ? (
                <Icon size={22} aria-hidden />
              ) : (
                <span className="flex h-5 items-end gap-0.5" aria-hidden>
                  {[1, 2, 3, 4].map((n) => (
                    <span
                      key={n}
                      className={cn("w-1 rounded-sm bg-current", n > index + 1 && "opacity-25")}
                      style={{ height: n * 5 }}
                    />
                  ))}
                </span>
              )}
            </span>
            <span className="flex-1">
              <strong className="block sm:text-[17px]">{title}</strong>
              <span
                className={cn(
                  "mt-1 block text-[13px] max-[360px]:mt-0.5 sm:text-sm",
                  active ? "text-white" : "text-ink-muted"
                )}
              >
                {subtitle}
              </span>
            </span>
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full",
                active
                  ? "bg-[var(--highlight)] text-[#101d37]"
                  : "border border-[var(--field-edge)]"
              )}
            >
              {active && <Check size={14} strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
