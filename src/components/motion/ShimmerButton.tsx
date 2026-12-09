"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "cn";

export interface ShimmerButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
  size?: "sm" | "md" | "lg";
}

export const ShimmerButton = React.forwardRef<
  HTMLButtonElement,
  ShimmerButtonProps
>(({ className, children, href, size = "md", ...props }, ref) => {
  const sizeClasses = {
    sm: "h-9 px-3.5 text-xs rounded-lg",
    md: "h-10 px-5 text-sm rounded-xl",
    lg: "h-11 px-6 text-sm rounded-xl",
  }[size];

  const baseClasses = cn(
    "group relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden bg-primary font-semibold text-primary-foreground shadow-indigo transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
    sizeClasses,
    className
  );

  const innerContent = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={baseClasses}>
        {innerContent}
      </Link>
    );
  }

  return (
    <button ref={ref} type="button" className={baseClasses} {...props}>
      {innerContent}
    </button>
  );
});

ShimmerButton.displayName = "ShimmerButton";
