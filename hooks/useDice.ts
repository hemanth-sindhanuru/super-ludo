"use client";

import { useState, useRef } from "react";

export function useDice() {
  const [isRolling, setIsRolling] = useState(false);
  const [displayValue, setDisplayValue] = useState<number | null>(null);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startRollAnimation(finalValue: number, onDone?: () => void) {
    setIsRolling(true);
    let ticks = 0;
    const maxTicks = 10;

    animRef.current = setInterval(() => {
      setDisplayValue(Math.floor(Math.random() * 6) + 1);
      ticks++;
      if (ticks >= maxTicks) {
        clearInterval(animRef.current!);
        setDisplayValue(finalValue);
        setIsRolling(false);
        onDone?.();
      }
    }, 60);
  }

  function stopAnimation() {
    if (animRef.current) clearInterval(animRef.current);
    setIsRolling(false);
  }

  return { isRolling, displayValue, startRollAnimation, stopAnimation };
}
