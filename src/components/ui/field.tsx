type FieldLabelProps = {
  htmlFor: string;
  children: string;
  required?: boolean;
};

export function FieldLabel({ htmlFor, children, required }: FieldLabelProps) {
  return (
    <label htmlFor={htmlFor} className="block min-w-0 text-sm font-bold text-ink">
      {children}
      {required && (
        <span className="ml-0.5 text-danger" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function fieldMessageId(id: string, error?: string, hint?: string) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
}

type FieldMessageProps = { id?: string; error?: string; hint?: string };

export function FieldMessage({ id, error, hint }: FieldMessageProps) {
  if (error) {
    return (
      <p id={id} role="alert" className="pt-1 text-[13px] font-semibold leading-5 text-danger">
        {error}
      </p>
    );
  }
  return hint ? <p id={id} className="text-[13px] leading-5 text-ink-muted">{hint}</p> : null;
}
