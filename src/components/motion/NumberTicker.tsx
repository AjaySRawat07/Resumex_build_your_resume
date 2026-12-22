"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { cn } from "cn";

interface NumberTickerProps {
  value: number;
  startValue?: number;
  duration?: number;
  delay?: number;
  prefix?: string;
  suffix?: string;
  decimalPlaces?: number;
  className?: string;
}

const subscribe = () => () => {};

export function NumberTicker({
  value,
  startValue = 0,
  duration = 0.9,
  delay = 0.08,
  prefix = "",
  suffix = "",
  decimalPlaces = 0,
  className,
}: NumberTickerProps) {
  // The server can't read media queries. Match its initial text during hydration.
  const reduced = useReducedMotion();
  const shouldReduceMotion = useSyncExternalStore(subscribe, () => !!reduced, () => false);
  const [displayValue, setDisplayValue] = useState(startValue);

  useEffect(() => {
    if (shouldReduceMotion) {
      return;
    }

    const controls = animate(startValue, value, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
    });

    return () => controls.stop();
  }, [value, startValue, duration, delay, shouldReduceMotion]);

  const effectiveValue = shouldReduceMotion ? value : displayValue;
  const formatted = Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(Number(effectiveValue.toFixed(decimalPlaces)));

  return (
    <span className={cn("font-mono tabular-nums", className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
