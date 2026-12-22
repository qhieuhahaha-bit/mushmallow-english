"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { canRecord, isPhone, recognitionCtor } from "@/lib/speaking/capture";

export interface Capabilities {
  signedIn: boolean;
  /** AI marking is switched on. */
  ai: boolean;
  /** The server's own speech service: transcripts with timings, and pronunciation scores. */
  stt: boolean;
}

/** What the server offers; null while it is being asked. */
export function useCapabilities(): Capabilities | null {
  const [caps, setCaps] = useState<Capabilities | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/speaking/capabilities")
      .then((r) => (r.ok ? (r.json() as Promise<Capabilities>) : Promise.reject(new Error("capabilities"))))
      .then((c) => live && setCaps(c))
      .catch(() => live && setCaps({ signedIn: false, ai: false, stt: false }));
    return () => {
      live = false;
    };
  }, []);
  return caps;
}

/**
 * How an answer is captured:
 * - server: record, then the speech service writes it down
 * - live: record while the browser writes it down
 * - dictate: the browser writes it down, nothing is recorded (phones)
 * - record: record only, the learner types what they said
 */
export type CaptureMethod = "server" | "live" | "dictate" | "record" | "none";

const never = () => () => {};
const deviceMethod = (): CaptureMethod => {
  const sr = !!recognitionCtor();
  if (sr && canRecord()) return isPhone() ? "dictate" : "live";
  return canRecord() ? "record" : sr ? "dictate" : "none";
};

/** The methods this device can use, best first. */
export function useCaptureMethods(caps: Capabilities | null): CaptureMethod[] {
  const device = useSyncExternalStore(never, deviceMethod, () => "none" as const);
  if (caps?.stt && device !== "none") return ["server"];
  if (device === "dictate") return canRecord() ? ["dictate", "record"] : ["dictate"];
  return [device];
}
