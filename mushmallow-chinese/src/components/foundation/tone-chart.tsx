import type { ToneInfo } from "@/types/content";

const X0 = 14;
const X1 = 106;
const y = (pitch: number) => 82 - (pitch - 1) * 18;

/** How the pitch moves on the five-level scale. */
export function ToneChart({ tone }: { tone: ToneInfo }) {
  const last = Math.max(tone.contour.length - 1, 1);
  // The neutral tone is short, so its line covers only the middle of the chart.
  const [from, to] = tone.tone === 0 ? [46, 72] : [X0 + 8, X1 - 8];
  const points = tone.contour.map((pitch, i) => `${from + ((to - from) * i) / last},${y(pitch)}`).join(" ");
  return (
    <svg viewBox="0 0 120 92" className="w-28 shrink-0" role="img" aria-label={`Đường giọng của ${tone.name}`}>
      {[1, 2, 3, 4, 5].map((level) => (
        <line key={level} x1={X0} x2={X1} y1={y(level)} y2={y(level)} className="stroke-border" />
      ))}
      <text x="0" y={y(5) + 4} fontSize="11" className="fill-muted-foreground">
        5
      </text>
      <text x="0" y={y(1) + 4} fontSize="11" className="fill-muted-foreground">
        1
      </text>
      <polyline
        points={points}
        fill="none"
        className="stroke-primary"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
