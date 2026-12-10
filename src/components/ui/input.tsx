import * as React from "react";
import { cn } from "cn";

export interface InputProps extends React.ComponentProps<"input"> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

function Input({
  className,
  wrapperClassName,
  type,
  label,
  hint,
  error,
  id,
  "aria-describedby": ariaDescribedBy,
  ...props
}: InputProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  const inputEl = (
    <input
      id={inputId}
      type={type}
      data-slot="input"
      aria-invalid={error ? true : props["aria-invalid"]}
      aria-describedby={describedBy}
      className={cn(
        "h-9 w-full min-w-0 rounded-sm border border-hairline bg-surface px-3 py-1.5 text-sm text-ink shadow-e0 transition-[border-color,box-shadow,background-color] duration-150 outline-none placeholder:text-ink-muted/70 hover:border-ink/25 focus-visible:border-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink/25 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-semibold file:text-ink",
        className
      )}
      {...props}
    />
  );

  if (!label && !hint && !error) {
    return inputEl;
  }

  return (
    <div className={cn("space-y-1.5", wrapperClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-ink"
        >
          {label}
          {props.required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {inputEl}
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

export { Input };
