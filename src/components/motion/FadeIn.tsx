"use client";

import type { ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "cn";

interface FadeInProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  yOffset?: number;
  inView?: boolean;
}

export function FadeIn({
  children,
  className,
  delay = 0,
  duration = 0.28,
  yOffset = 8,
  inView = false,
  ...props
}: FadeInProps) {
  const initialState = { opacity: 0, y: yOffset };
  const targetState = { opacity: 1, y: 0 };

  return (
    <motion.div
      initial={initialState}
      animate={inView ? undefined : targetState}
      whileInView={inView ? targetState : undefined}
      viewport={inView ? { once: true, margin: "-40px" } : undefined}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}
