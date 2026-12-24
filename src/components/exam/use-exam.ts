"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";

import { initialResponses, isAnswered } from "@/components/exercise/exercise-runner";
import type { PublicQuestion } from "@/lib/content/repository";
import { gradeTest, type TestGradeResult } from "@/lib/learning/actions";
import { rememberBand } from "@/lib/learning/mock-score";

interface Saved {
  responses: Record<string, string>;
  flags: string[];
  startedAt: number;
}

const storageKey = (slug: string) => `mm-exam:${slug}`;

function load(slug: string): Saved | null {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    const data = raw ? (JSON.parse(raw) as Saved) : null;
    return data && typeof data.startedAt === "number" && data.responses ? data : null;
  } catch {
    return null;
  }
}

/** True once the page runs in the browser (exam state lives in localStorage). */
export function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/**
 * State of one test sitting. Answers, flags and the start time are saved in
 * the browser after every change, so a reload or a lost connection keeps the
 * work. Submitting offline waits for the connection and then sends by itself.
 * Use only on the client (see useIsClient).
 */
export function useExam(slug: string, questions: PublicQuestion[]) {
  const [saved] = useState(() => load(slug));
  const [responses, setResponses] = useState<Record<string, string>>(
    () => saved?.responses ?? initialResponses(questions),
  );
  const [flags, setFlags] = useState<string[]>(() => saved?.flags ?? []);
  const [startedAt, setStartedAt] = useState(() => saved?.startedAt ?? Date.now());
  const [result, setResult] = useState<TestGradeResult | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [pending, startTransition] = useTransition();

  const graded = result?.ok ? new Map(result.results.map((r) => [r.key, r])) : null;
  const answered = questions.filter((q) => isAnswered(q, responses[q.key])).length;
  const restored = !!saved && Object.values(saved.responses).some((v) => v.trim());

  useEffect(() => {
    if (result?.ok) return;
    try {
      window.localStorage.setItem(storageKey(slug), JSON.stringify({ responses, flags, startedAt } satisfies Saved));
    } catch {
      // Storage full or blocked: the exam still works, it just is not saved.
    }
  }, [slug, responses, flags, startedAt, result]);

  const set = (key: string, value: string) => {
    if (!graded) setResponses((r) => ({ ...r, [key]: value }));
  };
  const toggleFlag = (key: string) => setFlags((f) => (f.includes(key) ? f.filter((k) => k !== key) : [...f, key]));

  const submit = () => {
    if (pending || result?.ok) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setWaiting(true);
      return;
    }
    const payload = Object.fromEntries(
      questions.filter((q) => isAnswered(q, responses[q.key])).map((q) => [q.key, responses[q.key].trim()]),
    );
    const timeSpentS = Math.min(Math.round((Date.now() - startedAt) / 1000), 86400);
    startTransition(async () => {
      let res: TestGradeResult;
      try {
        res = await gradeTest({ test: slug, responses: payload, timeSpentS, flags });
      } catch {
        res = { ok: false, offline: true, message: "Mất kết nối khi nộp bài." };
      }
      setWaiting(!res.ok && !!res.offline);
      setResult(res.ok || !res.offline ? res : null);
      if (res.ok) {
        window.localStorage.removeItem(storageKey(slug));
        rememberBand(slug, res.band);
      }
    });
  };

  // Waiting for the network: send as soon as it comes back.
  useEffect(() => {
    if (!waiting) return;
    window.addEventListener("online", submit);
    return () => window.removeEventListener("online", submit);
  });

  const retry = () => {
    window.localStorage.removeItem(storageKey(slug));
    setResponses(initialResponses(questions));
    setFlags([]);
    setStartedAt(Date.now());
    setResult(null);
    setWaiting(false);
  };

  return {
    questions,
    responses,
    set,
    flags,
    toggleFlag,
    submit,
    retry,
    result,
    graded,
    pending,
    answered,
    restored,
    waiting,
    startedAt,
  };
}
export type Exam = ReturnType<typeof useExam>;
