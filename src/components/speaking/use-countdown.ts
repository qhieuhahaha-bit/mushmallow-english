"use client";

import { useEffect, useRef, useState } from "react";

/** Counts down from `seconds` while `running`; calls `onEnd` once at zero. */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (!running) return;
    const until = Date.now() + seconds * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(t);
        end.current();
      }
    }, 250);
    return () => clearInterval(t);
  }, [running, seconds]);
  return running ? left : seconds;
}
