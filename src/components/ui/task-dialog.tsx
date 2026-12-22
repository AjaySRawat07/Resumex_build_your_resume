import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog";

interface Props {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  busy?: boolean;
  danger?: boolean;
  restoreFocus?: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function TaskDialog({
  icon: Icon,
  title,
  description,
  busy,
  danger,
  restoreFocus,
  children,
  footer,
}: Props) {
  return (
    <DialogContent
      showCloseButton={!busy}
      {...(!description && { "aria-describedby": undefined })}
      onCloseAutoFocus={(event) => {
        if (!restoreFocus) return;
        event.preventDefault();
        restoreFocus();
      }}
      className="studio flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[460px] [&_label]:text-sm"
    >
      <DialogHeader className="shrink-0 border-b border-hairline py-3 pr-14 pl-4 sm:py-4 sm:pl-6">
        <DialogTitle className="flex items-center gap-2.5 text-lg text-balance sm:text-xl">
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-xl ${danger ? "bg-danger-tint text-danger" : "bg-[#234ced] text-white shadow-[0_3px_8px_#1439ba26]"}`}
          >
            <Icon aria-hidden size={20} />
          </span>
          {title}
        </DialogTitle>
      </DialogHeader>
      <div className="grid min-h-0 auto-rows-max grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto overscroll-contain p-4 sm:gap-5 sm:p-6">
        {description && (
          <DialogDescription className="wrap-anywhere">{description}</DialogDescription>
        )}
        {children}
      </div>
      {footer && (
        <div className="shrink-0 border-t border-hairline bg-canvas px-4 py-3 sm:px-6 sm:py-4">
          {footer}
        </div>
      )}
    </DialogContent>
  );
}
