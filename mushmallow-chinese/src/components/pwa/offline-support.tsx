"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Keeps every page that was opened, so it still opens without a network. Only where the app has its own path. */
export function OfflineSupport() {
  const pathname = usePathname();

  useEffect(() => {
    if (!base || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(`${base}/sw.js`, { scope: base }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!base || !("serviceWorker" in navigator)) return;
    let left = false;
    navigator.serviceWorker.ready.then((registration) => {
      if (!left) registration.active?.postMessage({ visited: pathname === "/" ? base : base + pathname });
    });
    return () => {
      left = true;
    };
  }, [pathname]);

  return null;
}
