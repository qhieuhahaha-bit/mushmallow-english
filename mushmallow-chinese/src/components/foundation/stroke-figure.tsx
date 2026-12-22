"use client";

import { useEffect, useState } from "react";

import { GridLines } from "@/components/chinese/grid-lines";
import { loadStrokes } from "@/lib/strokes";
import type { Stroke } from "@/types/content";

/** A character with one of its strokes picked out in colour. */
export function StrokeFigure({ stroke }: { stroke: Stroke }) {
  const [paths, setPaths] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    loadStrokes(stroke.character).then(
      (data) => active && setPaths(data.strokes),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [stroke.character]);

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Nét ${stroke.name.toLowerCase()} trong chữ ${stroke.character}`}
      className="aspect-square w-24 shrink-0 rounded-lg border bg-card"
    >
      <GridLines />
      <g transform="translate(6 81.4) scale(0.0859 -0.0859)">
        {paths.map((d, i) => (
          <path key={i} d={d} className={i === stroke.strokeIndex ? "fill-seal" : "fill-muted-foreground/35"} />
        ))}
      </g>
    </svg>
  );
}
