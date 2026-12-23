import type { MapFigure as MapData } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

const AREA = {
  building: "fill-card stroke-foreground/60",
  green: "fill-sage-soft stroke-sage",
  water: "fill-sky-soft stroke-sky",
  paved: "fill-muted stroke-foreground/30",
} as const;

const LINE = {
  road: "stroke-foreground opacity-25",
  path: "stroke-foreground opacity-25",
  river: "stroke-sky",
} as const;

/**
 * The map or plan of a labelling task, drawn from data so it follows the theme
 * and stays sharp. The description says what is printed on the map (never which
 * letter is which place) for learners who use a screen reader.
 */
export function MapFigure({ map }: { map: MapData }) {
  return (
    <figure lang="en" className="space-y-2 rounded-lg border bg-muted/30 p-3">
      <figcaption className="text-center text-sm font-semibold">{map.title}</figcaption>
      <svg
        viewBox={`0 0 100 ${map.height}`}
        role="img"
        aria-label={map.description}
        className="mx-auto block w-full max-w-2xl rounded-md bg-background"
      >
        {(["river", "road", "path"] as const).map((kind) => (
          // One see-through group per kind, so crossings are not darker.
          <g key={kind} className={LINE[kind]}>
            {map.lines
              .filter((l) => l.kind === kind)
              .map((l, i) => (
                <polyline
                  key={i}
                  points={l.points.map((p) => p.join(",")).join(" ")}
                  strokeWidth={l.width}
                  strokeLinejoin="round"
                  strokeLinecap={kind === "path" ? "butt" : "square"}
                  strokeDasharray={kind === "path" ? "1.6 1" : undefined}
                  className="fill-none"
                />
              ))}
          </g>
        ))}
        {map.areas.map((a, i) => (
          <rect
            key={`a${i}`}
            x={a.x}
            y={a.y}
            width={a.w}
            height={a.h}
            rx={a.kind === "green" || a.kind === "water" ? 2 : 0.4}
            strokeWidth={0.35}
            className={AREA[a.kind]}
          />
        ))}
        {map.markers.map((m) => (
          <g key={m.letter}>
            <rect
              x={m.x - m.w / 2}
              y={m.y - m.h / 2}
              width={m.w}
              height={m.h}
              rx={0.4}
              strokeWidth={0.5}
              className="fill-butter-soft stroke-foreground/70"
            />
            <text x={m.x} y={m.y + 1.6} textAnchor="middle" fontSize={4.6} className="fill-foreground font-bold">
              {m.letter}
            </text>
          </g>
        ))}
        {map.labels.map((l, i) => (
          <text key={`t${i}`} x={l.x} y={l.y} textAnchor="middle" fontSize={3.2} className="fill-foreground">
            {l.text.split("\n").map((line, j) => (
              <tspan key={j} x={l.x} dy={j === 0 ? 0 : 3.8}>
                {line}
              </tspan>
            ))}
          </text>
        ))}
        {map.north && (
          <g transform={`translate(95 7)`} className="fill-foreground">
            <path d="M0 -3.4 L1.5 1 L0 0 L-1.5 1 Z" />
            <text y={4.6} textAnchor="middle" fontSize={3} className="font-semibold">
              N
            </text>
          </g>
        )}
      </svg>
    </figure>
  );
}
