"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const IDLE_MS = 5 * 60_000;
const SAVE_EVERY_S = 60;

/**
 * Counts real study time: only while running, with the tab visible and the
 * learner active in the last five minutes. Hands the seconds to `save` about
 * once a minute and whenever the page is hidden or left. Seconds that could
 * not be saved are kept and sent with the next batch.
 */
export function useStudyTimer(initialSeconds: number, save: (seconds: number) => Promise<boolean>) {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(initialSeconds);
  const unsaved = useRef(0);
  const lastActive = useRef(0);

  const flush = useCallback(async () => {
    const n = Math.min(Math.round(unsaved.current), 900);
    if (n <= 0) return true;
    unsaved.current -= n;
    const ok = await save(n).catch(() => false);
    if (!ok) unsaved.current += n;
    return ok;
  }, [save]);

  useEffect(() => {
    if (!running) return;
    let last = Date.now();
    let sinceSave = 0;
    lastActive.current = last;
    const active = () => {
      lastActive.current = Date.now();
    };
    const tick = setInterval(() => {
      const now = Date.now();
      // A sleeping laptop wakes with one huge gap: count at most two seconds a tick.
      const dt = Math.min((now - last) / 1000, 2);
      last = now;
      if (document.visibilityState !== "visible" || now - lastActive.current > IDLE_MS) return;
      unsaved.current += dt;
      sinceSave += dt;
      setSeconds((s) => s + dt);
      if (sinceSave >= SAVE_EVERY_S) {
        sinceSave = 0;
        void flush();
      }
    }, 1000);
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const events = ["pointerdown", "keydown", "scroll", "pointermove"] as const;
    for (const e of events) window.addEventListener(e, active, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(tick);
      for (const e of events) window.removeEventListener(e, active);
      document.removeEventListener("visibilitychange", onHide);
      void flush();
    };
  }, [running, flush]);

  return { running, setRunning, seconds: Math.floor(seconds) };
}

export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
