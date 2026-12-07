"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Eraser, Highlighter as HighlighterIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Lets learners highlight words in the passage, the question paper and the
 * transcript, like underlining on a paper test. Uses the CSS Custom Highlight
 * API, so the page's DOM is never changed (React keeps working normally).
 * Areas that can be highlighted carry `data-highlightable`.
 */
const NAME = "mm-learner";

type HighlightApi = { highlights: Map<string, unknown> };
type HighlightCtor = new (...ranges: Range[]) => unknown;

function highlightSupported() {
  return (
    typeof CSS !== "undefined" &&
    "highlights" in CSS &&
    typeof (globalThis as { Highlight?: unknown }).Highlight === "function"
  );
}

const noop = () => () => {};

interface Ctx {
  on: boolean;
  count: number;
}
const HighlightContext = createContext<Ctx>({ on: false, count: 0 });

export function useHighlighting() {
  return useContext(HighlightContext);
}

export function HighlightProvider({ children }: { children: React.ReactNode }) {
  const supported = useSyncExternalStore(noop, highlightSupported, () => false);
  const [on, setOn] = useState(false);
  const ranges = useRef<Range[]>([]);
  const [count, setCount] = useState(0);

  const paint = useCallback(() => {
    if (!highlightSupported()) return;
    const api = CSS as unknown as HighlightApi;
    const Ctor = (globalThis as unknown as { Highlight: HighlightCtor }).Highlight;
    // Drop ranges whose text was re-rendered away.
    ranges.current = ranges.current.filter((r) => r.startContainer.isConnected && r.endContainer.isConnected);
    api.highlights.set(NAME, new Ctor(...ranges.current));
    setCount(ranges.current.length);
  }, []);

  useEffect(() => {
    if (!on || !supported) return;
    const capture = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      const host = (n: Node) => (n instanceof Element ? n : n.parentElement)?.closest("[data-highlightable]");
      if (!host(range.startContainer) || !host(range.endContainer)) return;
      ranges.current.push(range.cloneRange());
      sel.removeAllRanges();
      paint();
    };
    document.addEventListener("mouseup", capture);
    document.addEventListener("touchend", capture);
    document.addEventListener("keyup", capture);
    return () => {
      document.removeEventListener("mouseup", capture);
      document.removeEventListener("touchend", capture);
      document.removeEventListener("keyup", capture);
    };
  }, [on, supported, paint]);

  useEffect(
    () => () => {
      if (highlightSupported()) (CSS as unknown as HighlightApi).highlights.delete(NAME);
    },
    [],
  );

  const clear = () => {
    ranges.current = [];
    paint();
  };

  return (
    <HighlightContext.Provider value={{ on, count }}>
      {supported && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-3 py-2">
          <Button size="sm" variant={on ? "butter" : "outline"} onClick={() => setOn((v) => !v)} aria-pressed={on}>
            <HighlighterIcon aria-hidden /> {on ? "Đang bật bút tô sáng" : "Bật bút tô sáng"}
          </Button>
          <Button size="sm" variant="ghost" onClick={clear} disabled={count === 0}>
            <Eraser aria-hidden /> Xoá tô sáng
          </Button>
          <span className={cn("text-sm text-muted-foreground", !on && "sr-only")}>
            Bôi đen chữ trong bài đọc, đề bài hoặc transcript để tô sáng.
          </span>
        </div>
      )}
      {children}
    </HighlightContext.Provider>
  );
}
