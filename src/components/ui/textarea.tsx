import * as React from "react";
import { cn } from "cn";

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

function Textarea({
  className,
  wrapperClassName,
  label,
  hint,
  error,
  id,
  "aria-describedby": ariaDescribedBy,
  ...props
}: TextareaProps) {
  const autoId = React.useId();
  const textareaId = id ?? autoId;
  const hintId = hint ? `${textareaId}-hint` : undefined;
  const errorId = error ? `${textareaId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  const textareaEl = (
    <textarea
      id={textareaId}
      data-slot="textarea"
      aria-invalid={error ? true : props["aria-invalid"]}
      aria-describedby={describedBy}
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-sm border border-hairline bg-surface px-3 py-2 text-sm leading-relaxed text-ink shadow-e0 transition-[border-color,box-shadow,background-color] duration-150 outline-none placeholder:text-ink-muted/70 hover:border-ink/25 focus-visible:border-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink/25 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20",
        className
      )}
      {...props}
    />
  );

  if (!label && !hint && !error) {
    return textareaEl;
  }

  return (
    <div className={cn("space-y-1.5", wrapperClassName)}>
      {label && (
        <label
          htmlFor={textareaId}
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
