import type { Tone } from "@/lib/navigation";

const STROKE: Record<Tone, string> = {
  butter: "var(--butter)",
  blush: "var(--blush)",
  sky: "var(--sky)",
  sage: "var(--sage)",
  lavender: "var(--lavender)",
};

/** Circular progress (0–100) with the percentage in the middle. */
export function ProgressRing({
  value,
  size = 72,
  tone = "sage",
  label,
}: {
  value: number;
  size?: number;
  tone?: Tone;
  label: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${Math.round(clamped)}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={STROKE[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
        />
      </svg>
      <span className="absolute text-sm font-semibold tabular-nums">{Math.round(clamped)}%</span>
    </div>
  );
}
