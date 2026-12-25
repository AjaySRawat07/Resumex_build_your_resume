"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="studio toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-signal" />,
        info: <InfoIcon className="size-4 text-accent-ink" />,
        warning: <TriangleAlertIcon className="size-4 text-warn" />,
        error: <OctagonXIcon className="size-4 text-danger" />,
        loading: <Loader2Icon className="size-4 animate-spin text-accent-ink" />,
      }}
      style={
        {
          "--normal-bg": "var(--surface)",
          "--normal-text": "var(--ink)",
          "--normal-border": "var(--hairline)",
          "--success-text": "var(--signal)",
          "--info-text": "var(--accent-ink)",
          "--warning-text": "var(--warn)",
          "--error-text": "var(--danger)",
          "--border-radius": "var(--radius-lg)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast shadow-e3 border border-hairline",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
