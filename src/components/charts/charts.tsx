"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export interface Point {
  /** Short axis label. */
  label: string;
  /** Null where there is nothing to show; never drawn as zero. */
  value: number | null;
  /** Full description for the tooltip and the table. */
  name: string;
}

const format = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const niceMax = (v: number) => {
  const step = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  return ([1, 2, 5, 10].map((m) => m * step).find((m) => m >= v) ?? v) || 1;
};

/** Which axis labels to print so that they never collide on a phone. */
const every = (n: number) => Math.max(1, Math.ceil(n / 7));

function DataTable({ title, points, unit }: { title: string; points: Point[]; unit: string }) {
  return (
    <details className="text-sm">
      <summary className="w-fit cursor-pointer text-muted-foreground">Xem dạng bảng</summary>
      <div className="mt-2 max-h-64 overflow-auto" tabIndex={0} role="region" aria-label={`Bảng: ${title}`}>
        <table className="w-full max-w-md">
          <thead>
            <tr className="text-left">
              <th scope="col" className="py-1 pr-4 font-medium">
                Thời gian
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                {title} ({unit})
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.name} className="border-t">
                <th scope="row" className="py-1 pr-4 text-left font-normal">
                  {p.name}
                </th>
                <td className="py-1 text-right tabular-nums">{p.value === null ? "–" : format(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** One measure over time, as bars or a line. Hovering or focusing a point shows its value. */
export function TimeChart({
  title,
  unit,
  points,
  kind,
  max,
  min = 0,
}: {
  title: string;
  unit: string;
  points: Point[];
  kind: "bars" | "line";
  /** Fixed top of the scale, e.g. 100 for percentages. */
  max?: number;
  min?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const known = points.flatMap((p, i) => (p.value === null ? [] : [{ i, value: p.value }]));
  const top = max ?? niceMax(Math.max(0, ...known.map((k) => k.value)));
  const y = (v: number) => (100 * (Math.min(v, top) - min)) / (top - min);
  const x = (i: number) => (100 * (i + 0.5)) / points.length;
  const last = known.at(-1);
  const shown = active !== null ? points[active] : null;

  return (
    <figure className="space-y-2">
      <figcaption className="flex min-h-7 flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-medium">{title}</span>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {shown ? (
            <>
              <strong className="text-base text-foreground tabular-nums">
                {shown.value === null ? "Không có dữ liệu" : `${format(shown.value)} ${unit}`}
              </strong>{" "}
              · {shown.name}
            </>
          ) : (
            unit
          )}
        </span>
      </figcaption>
      <div className="grid grid-cols-[2.25rem_1fr] gap-x-2">
        <div className="relative h-40 text-right text-xs text-muted-foreground tabular-nums" aria-hidden>
          <span className="absolute top-0 right-0 -translate-y-1/2">{format(top)}</span>
          <span className="absolute top-1/2 right-0 -translate-y-1/2">{format((top + min) / 2)}</span>
          <span className="absolute right-0 bottom-0 translate-y-1/2">{format(min)}</span>
        </div>
        <div className="relative h-40" onMouseLeave={() => setActive(null)}>
          {[0, 50, 100].map((g) => (
            <div key={g} className="absolute inset-x-0 border-t border-border" style={{ bottom: `${g}%` }} aria-hidden />
          ))}
          {kind === "line" && (
            <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
              {known.slice(1).map((k, n) => (
                <line
                  key={k.i}
                  x1={`${x(known[n].i)}%`}
                  y1={`${100 - y(known[n].value)}%`}
                  x2={`${x(k.i)}%`}
                  y2={`${100 - y(k.value)}%`}
                  stroke="var(--chart)"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              ))}
              {known.map((k) => (
                <circle
                  key={k.i}
                  cx={`${x(k.i)}%`}
                  cy={`${100 - y(k.value)}%`}
                  r={active === k.i ? 6 : 4}
                  fill="var(--chart)"
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              ))}
            </svg>
          )}
          <ul className="absolute inset-0 flex" aria-label={title}>
            {points.map((p, i) => (
              <li key={p.name} className="relative h-full flex-1">
                <button
                  type="button"
                  className="absolute inset-0 flex items-end justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`${p.name}: ${p.value === null ? "không có dữ liệu" : `${format(p.value)} ${unit}`}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(i)}
                >
                  {kind === "bars" && !!p.value && (
                    <span
                      className={cn("w-[calc(100%-2px)] max-w-6 rounded-t bg-chart", active !== null && active !== i && "opacity-50")}
                      style={{ height: `${Math.max(1.5, y(p.value))}%` }}
                    />
                  )}
                </button>
              </li>
            ))}
          </ul>
          {last && kind === "line" && (
            <span
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-6 text-xs font-semibold tabular-nums"
              style={{ left: `${Math.min(97, x(last.i))}%`, top: `${100 - y(last.value)}%` }}
              aria-hidden
            >
              {format(last.value)}
            </span>
          )}
        </div>
        <span />
        <div className="flex pt-1 text-xs text-muted-foreground" aria-hidden>
          {points.map((p, i) => (
            <span key={p.name} className="relative h-4 flex-1">
              {(points.length - 1 - i) % every(points.length) === 0 && (
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{p.label}</span>
              )}
            </span>
          ))}
        </div>
      </div>
      <DataTable title={title} points={points} unit={unit} />
    </figure>
  );
}

/** On a phone the calendar is wider than the screen: open it at the latest weeks. */
const showLatest = (el: HTMLDivElement | null) => {
  if (el) el.scrollLeft = el.scrollWidth;
};

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const viDate = (day: string) => day.split("-").reverse().join("/");

/** Minutes studied per day; `days` starts on a Monday. */
export function Heatmap({ days, goal }: { days: { day: string; minutes: number }[]; goal: number }) {
  const [active, setActive] = useState<number | null>(null);
  // Steps are read against the learner's own daily goal.
  const level = (m: number) => (m === 0 ? 0 : m < goal / 2 ? 1 : m < goal ? 2 : m < goal * 2 ? 3 : 4);
  const color = (l: number) => (l === 0 ? "var(--muted)" : `var(--heat-${l})`);
  const names = ["không học", `dưới ${Math.round(goal / 2)} phút`, `dưới ${goal} phút`, "đạt mục tiêu", "gấp đôi mục tiêu"];
  const d = active === null ? null : days[active];
  const total = days.filter((x) => x.minutes > 0).length;
  return (
    <figure className="space-y-3">
      <figcaption className="flex min-h-7 flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-medium">Lịch học {Math.ceil(days.length / 7)} tuần gần nhất</span>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {d ? (
            <>
              <strong className="text-base text-foreground tabular-nums">{d.minutes} phút</strong> · {viDate(d.day)}
            </>
          ) : (
            `${total} ngày có học`
          )}
        </span>
      </figcaption>
      <div ref={showLatest} className="overflow-x-auto pb-1" tabIndex={0} role="region" aria-label="Lịch học theo ngày">
        <div className="flex w-max gap-2">
          <div className="grid grid-rows-7 gap-0.5 text-xs leading-4 text-muted-foreground" aria-hidden>
            {WEEKDAYS.map((w, i) => (
              <span key={w} className="h-4">
                {i % 2 === 0 ? w : ""}
              </span>
            ))}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-0.5" role="img" aria-label={`${total} ngày có học trong ${days.length} ngày. Bảng số liệu ở bên dưới.`} onMouseLeave={() => setActive(null)}>
            {days.map((x, i) => (
              <span
                key={x.day}
                className={cn("size-4 rounded-[3px]", active === i && "ring-2 ring-foreground")}
                style={{ background: color(level(x.minutes)) }}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {names.map((n, l) => (
          <li key={n} className="flex items-center gap-1.5">
            <span className="size-3 rounded-[3px]" style={{ background: color(l) }} aria-hidden /> {n}
          </li>
        ))}
      </ul>
      <DataTable
        title="Thời gian học"
        unit="phút"
        points={days.filter((x) => x.minutes > 0).map((x) => ({ label: x.day, name: viDate(x.day), value: x.minutes }))}
      />
    </figure>
  );
}
