"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Eraser, Highlighter as HighlighterIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Lets learners highlight words anywhere in the page content (theory, exercises,
 * reading passages, question papers, transcripts), like a marker on paper.
 * Uses the CSS Custom Highlight API, so the page's DOM is never changed and
 * React keeps working normally. Highlights last until the learner leaves the
 * page or clears them. Areas that can be highlighted carry
 * `data-highlightable` (the app's <main>); `data-no-highlight` opts a part out.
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

/** The text position under a click or tap, if the browser can tell. */
function pointAt(x: number, y: number): { node: Node; offset: number } | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  const p = d.caretPositionFromPoint?.(x, y);
  if (p) return { node: p.offsetNode, offset: p.offset };
  const r = d.caretRangeFromPoint?.(x, y);
  return r ? { node: r.startContainer, offset: r.startOffset } : null;
}

const hostOf = (n: Node) => {
  const el = n instanceof Element ? n : n.parentElement;
  return el && !el.closest("[data-no-highlight], input, textarea, select") ? el.closest("[data-highlightable]") : null;
};

/** Floating marker button for the whole app. */
export function Highlighter() {
  const supported = useSyncExternalStore(noop, highlightSupported, () => false);
  const pathname = usePathname();
  const [on, setOn] = useState(false);
  const [count, setCount] = useState(0);
  const ranges = useRef<Range[]>([]);

  const paint = useCallback(() => {
    if (!highlightSupported()) return;
    const Ctor = (globalThis as unknown as { Highlight: HighlightCtor }).Highlight;
    // Drop ranges whose text was re-rendered away.
    ranges.current = ranges.current.filter((r) => r.startContainer.isConnected && r.endContainer.isConnected);
    (CSS as unknown as HighlightApi).highlights.set(NAME, new Ctor(...ranges.current));
    setCount(ranges.current.length);
  }, []);

  // A new page starts clean.
  useEffect(() => {
    ranges.current = [];
    paint();
  }, [pathname, paint]);

  useEffect(() => {
    if (!on || !supported) return;
    const capture = (e: Event) => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (!hostOf(range.startContainer) || !hostOf(range.endContainer)) return;
        ranges.current.push(range.cloneRange());
        sel.removeAllRanges();
        paint();
        return;
      }
      // A plain click or tap on highlighted text removes that highlight.
      const pt =
        e instanceof MouseEvent
          ? { x: e.clientX, y: e.clientY }
          : e instanceof TouchEvent && e.changedTouches[0]
            ? { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
            : null;
      const at = pt && pointAt(pt.x, pt.y);
      if (!at) return;
      const before = ranges.current.length;
      ranges.current = ranges.current.filter((r) => {
        try {
          return !r.isPointInRange(at.node, at.offset);
        } catch {
          return true;
        }
      });
      if (ranges.current.length !== before) paint();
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

  if (!supported) return null;

  return (
    <div
      data-no-highlight
      className="fixed right-4 bottom-24 z-30 flex items-center gap-1 rounded-full border bg-card/95 p-1 shadow-lg backdrop-blur md:right-6 md:bottom-6"
    >
      <Button
        size="sm"
        variant={on ? "butter" : "ghost"}
        className="rounded-full"
        onClick={() => setOn((v) => !v)}
        aria-pressed={on}
        title={on ? "Tắt bút tô sáng" : "Bật bút tô sáng"}
      >
        <HighlighterIcon aria-hidden />
        <span className={cn(!on && "sr-only sm:not-sr-only")}>{on ? "Đang tô sáng" : "Bút tô sáng"}</span>
      </Button>
      {on && (
        <span className="hidden px-1 text-xs text-muted-foreground lg:inline">
          Bôi đen chữ để tô · bấm vào chỗ đã tô để bỏ
        </span>
      )}
      {count > 0 && (
        <Button
          size="sm"
          variant="ghost"
          className="rounded-full"
          onClick={() => {
            ranges.current = [];
            paint();
          }}
          title="Xoá hết tô sáng"
        >
          <Eraser aria-hidden />
          <span className="sr-only">Xoá hết tô sáng</span>
          <span aria-hidden className="tabular-nums">
            {count}
          </span>
        </Button>
      )}
    </div>
  );
}
