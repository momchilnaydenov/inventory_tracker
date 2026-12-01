"use client";

import { useEffect, useRef } from "react";
import { animate, useMotionValue, useMotionValueEvent } from "framer-motion";
import { useState } from "react";

export function AnimatedNumber({
  value,
  from,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  /** start here on first render (e.g. 0 to count up); defaults to `value` */
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const start = from ?? value;
  const motionValue = useMotionValue(start);
  const [display, setDisplay] = useState(start);
  const prev = useRef(start);

  useMotionValueEvent(motionValue, "change", (latest) => {
    setDisplay(latest);
  });

  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: 0.5,
      ease: "easeOut",
      onUpdate: (v) => motionValue.set(v),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, motionValue]);

  return (
    <span className={className}>
      {prefix}
      {display.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}
