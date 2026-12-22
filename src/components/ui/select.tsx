import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.ComponentProps<"select"> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
  wrapperClassName?: string;
}

function Select({
  className,
  wrapperClassName,
  label,
  hint,
  error,
  options,
  children,
  id,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SelectProps) {
  const autoId = React.useId();
  const selectId = id ?? autoId;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  const selectEl = (
    <div className="relative">
      <select
        id={selectId}
        data-slot="select"
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={describedBy}
        className={cn(
          "h-11 w-full appearance-none rounded-sm border border-hairline bg-surface pl-3 pr-8 text-base text-ink shadow-e0 transition-[border-color,box-shadow] duration-150 outline-none hover:border-ink/25 focus-visible:border-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink/25 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20",
          className
        )}
        {...props}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
      />
    </div>
  );

  if (!label && !hint && !error) {
    return selectEl;
  }

  return (
    <div className={cn("space-y-1.5", wrapperClassName)}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold text-ink"
        >
          {label}
        </label>
      )}
      {selectEl}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export { Select };
