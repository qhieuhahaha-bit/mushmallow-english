"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Eraser, Highlighter as HighlighterIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Lets learners highlight words anywhere in the page content (theory, exercises,
 * reading passages, question papers, transcripts) in one of six marker
 * colours, like on paper. Uses the CSS Custom Highlight API, so the page's DOM
 * is never changed and React keeps working normally. Highlights last until
 * the learner leaves the page or clears them. Areas that can be highlighted
 * carry `data-highlightable` (the app's <main>); `data-no-highlight` opts a
 * part out. The control sits in the sticky top bar so it is always in view.
 */
export const MARKER_COLORS = [
  { id: "yellow", name: "Vàng" },
  { id: "green", name: "Xanh lá" },
  { id: "blue", name: "Xanh dương" },
  { id: "pink", name: "Hồng" },
  { id: "orange", name: "Cam" },
  { id: "purple", name: "Tím" },
] as const;
type Color = (typeof MARKER_COLORS)[number]["id"];
const STORAGE_KEY = "mm-marker-color";

type HighlightApi = { highlights: Map<string, unknown> };
type HighlightCtor = new (...ranges: Range[]) => unknown;
type Mark = { range: Range; color: Color };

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

/** Marker toggle for the top bar; the colour strip opens just below the bar. */
export function Highlighter() {
  const supported = useSyncExternalStore(noop, highlightSupported, () => false);
  const pathname = usePathname();
  const [on, setOn] = useState(false);
  // Nothing renders on the server (supported is false there), so reading
  // storage while initialising cannot cause a hydration mismatch.
  const [color, setColorState] = useState<Color>(() => {
    if (typeof window === "undefined") return "yellow";
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      /* storage blocked */
    }
    return MARKER_COLORS.find((c) => c.id === saved)?.id ?? "yellow";
  });
  const [count, setCount] = useState(0);
  const marks = useRef<Mark[]>([]);

  const setColor = (c: Color) => {
    setColorState(c);
    setOn(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, c);
    } catch {
      /* private mode: the choice just isn't remembered */
    }
  };

  const paint = useCallback(() => {
    if (!highlightSupported()) return;
    const api = CSS as unknown as HighlightApi;
    const Ctor = (globalThis as unknown as { Highlight: HighlightCtor }).Highlight;
    // Drop ranges whose text was re-rendered away.
    marks.current = marks.current.filter((m) => m.range.startContainer.isConnected && m.range.endContainer.isConnected);
    for (const c of MARKER_COLORS) {
      api.highlights.set(`mm-${c.id}`, new Ctor(...marks.current.filter((m) => m.color === c.id).map((m) => m.range)));
    }
    setCount(marks.current.length);
  }, []);

  // A new page starts clean.
  useEffect(() => {
    marks.current = [];
    paint();
  }, [pathname, paint]);

  useEffect(() => {
    if (!on || !supported) return;
    const capture = (e: Event) => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (!hostOf(range.startContainer) || !hostOf(range.endContainer)) return;
        marks.current.push({ range: range.cloneRange(), color });
        sel.removeAllRanges();
        paint();
        return;
      }
      // A plain click or tap on highlighted text removes that highlight.
      const pt =
        e instanceof MouseEvent
          ? { x: e.clientX, y: e.clientY }
          : typeof TouchEvent !== "undefined" && e instanceof TouchEvent && e.changedTouches[0]
            ? { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
            : null;
      const at = pt && pointAt(pt.x, pt.y);
      if (!at || !hostOf(at.node)) return;
      const before = marks.current.length;
      marks.current = marks.current.filter((m) => {
        try {
          return !m.range.isPointInRange(at.node, at.offset);
        } catch {
          return true;
        }
      });
      if (marks.current.length !== before) paint();
    };
    document.addEventListener("mouseup", capture);
    document.addEventListener("touchend", capture);
    document.addEventListener("keyup", capture);
    return () => {
      document.removeEventListener("mouseup", capture);
      document.removeEventListener("touchend", capture);
      document.removeEventListener("keyup", capture);
    };
  }, [on, supported, color, paint]);

  useEffect(
    () => () => {
      if (!highlightSupported()) return;
      for (const c of MARKER_COLORS) (CSS as unknown as HighlightApi).highlights.delete(`mm-${c.id}`);
    },
    [],
  );

  if (!supported) return null;

  const current = MARKER_COLORS.find((c) => c.id === color)!;

  return (
    <div data-no-highlight className="contents">
      <Button
        variant={on ? "butter" : "outline"}
        size="sm"
        className="h-9 shrink-0"
        onClick={() => setOn((v) => !v)}
        aria-pressed={on}
        aria-expanded={on}
        aria-controls="marker-tools"
        title={on ? "Tắt bút tô sáng" : "Bật bút tô sáng"}
      >
        <span className="relative mr-0.5">
          <HighlighterIcon aria-hidden />
          <span
            aria-hidden
            className="absolute -right-1 -bottom-1 size-2.5 rounded-full ring-2 ring-card"
            style={{ backgroundColor: `var(--hl-${color})` }}
          />
        </span>
        <span className="hidden sm:inline">{on ? "Đang tô sáng" : "Tô sáng"}</span>
      </Button>

      {on && (
        <div
          id="marker-tools"
          role="toolbar"
          aria-label="Bút tô sáng"
          className="absolute inset-x-0 top-full flex items-center gap-3 border-b bg-card/95 px-4 py-2 shadow-sm backdrop-blur lg:px-8"
        >
          <div role="radiogroup" aria-label="Màu bút" className="flex items-center gap-1.5">
            {MARKER_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={c.id === color}
                aria-label={c.name}
                title={c.name}
                onClick={() => setColor(c.id)}
                className={cn(
                  "flex size-7 items-center justify-center rounded-full border border-foreground/15 transition-transform outline-none",
                  "hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  c.id === color && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-card",
                )}
                style={{ backgroundColor: `var(--hl-${c.id})` }}
              >
                {c.id === color && <Check className="size-3.5 text-foreground/80" aria-hidden />}
              </button>
            ))}
          </div>
          <span className="hidden text-sm text-muted-foreground md:inline">
            Bút <span className="font-medium text-foreground">{current.name.toLowerCase()}</span>: bôi đen chữ để tô,
            bấm vào chỗ đã tô để bỏ.
          </span>
          <div className="ml-auto flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              disabled={count === 0}
              onClick={() => {
                marks.current = [];
                paint();
              }}
            >
              <Eraser aria-hidden />
              <span className="sr-only sm:not-sr-only">Xoá hết</span>
              {count > 0 && <span className="tabular-nums">({count})</span>}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOn(false)}>
              Xong
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
