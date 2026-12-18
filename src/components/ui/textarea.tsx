import * as React from "react";
import { cn } from "cn";

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
  showCount?: boolean;
  maxCount?: number;
}

function getCharacterCount(
  value: React.ComponentProps<"textarea">["value"],
  defaultValue: React.ComponentProps<"textarea">["defaultValue"]
): number {
  if (typeof value === "string") return value.length;
  if (typeof value === "number") return String(value).length;
  if (Array.isArray(value)) return value.join("\n").length;
  if (typeof defaultValue === "string") return defaultValue.length;
  if (typeof defaultValue === "number") return String(defaultValue).length;
  return 0;
}

function Textarea({
  className,
  wrapperClassName,
  label,
  hint,
  error,
  id,
  showCount = false,
  maxCount = 15_000,
  value,
  defaultValue,
  "aria-describedby": ariaDescribedBy,
  ...props
}: TextareaProps) {
  const autoId = React.useId();
  const textareaId = id ?? autoId;
  const hintId = hint ? `${textareaId}-hint` : undefined;
  const errorId = error ? `${textareaId}-error` : undefined;
  const countId = showCount ? `${textareaId}-count` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId, countId].filter(Boolean).join(" ") ||
    undefined;

  const charCount = showCount ? getCharacterCount(value, defaultValue) : 0;
  const isOverLimit = showCount && maxCount > 0 && charCount > maxCount;

  const textareaEl = (
    <textarea
      id={textareaId}
      data-slot="textarea"
      value={value}
      defaultValue={defaultValue}
      aria-invalid={error ? true : props["aria-invalid"]}
      aria-describedby={describedBy}
      className={cn(
        "block [field-sizing:fixed] min-h-20 w-full resize-none overflow-y-auto overflow-x-hidden rounded-sm border border-hairline bg-surface px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-ink shadow-e0 transition-[border-color,box-shadow,background-color] duration-150 outline-none placeholder:text-ink-muted/70 hover:border-ink/25 focus-visible:border-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink/25 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20",
        className
      )}
      {...props}
    />
  );

  if (!label && !hint && !error && !showCount) {
    return textareaEl;
  }

  return (
    <div className={cn("min-w-0 space-y-1.5", wrapperClassName)}>
      {(label || showCount) && (
        <div className="flex items-baseline justify-between gap-2">
          {label ? (
            <label
              htmlFor={textareaId}
              className="min-w-0 truncate text-xs font-semibold text-ink"
            >
              {label}
              {props.required && (
                <span className="ml-0.5 text-danger" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          ) : (
            <span />
          )}
          {showCount && (
            <span
              id={countId}
              data-testid={`${textareaId}-char-count`}
              aria-live="polite"
              className={cn(
                "shrink-0 font-mono text-[11px] whitespace-nowrap tabular-nums",
                isOverLimit ? "font-semibold text-warn" : "text-ink-muted"
              )}
            >
              {charCount.toLocaleString("en-US")} /{" "}
              {maxCount.toLocaleString("en-US")}
            </span>
          )}
        </div>
      )}
      {textareaEl}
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

export { Textarea };
