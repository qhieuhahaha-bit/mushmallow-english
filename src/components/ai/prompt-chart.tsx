import type { PromptVisual } from "@/lib/content/schema";

type ChartData = Extract<PromptVisual, { headers: string[] }>;

const W = 640;
const H = 340;
const PLOT = { left: 46, right: 14, top: 28, bottom: 44 };
/** Series colours in a fixed order (see --chart-* in globals.css). */
const color = (i: number) => `var(--chart-${i + 1})`;

/** Round axis steps so the top gridline is at or above the largest value. */
export function axisTicks(max: number): number[] {
  const rough = max / 5;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough)!;
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => Number((i * step).toFixed(6)));
}

/** Splits a long label over lines of about `width` characters. */
function wrap(label: string, width: number): string[] {
  return label.split(" ").reduce<string[]>((lines, w) => {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${w}`.length <= width) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
    return lines;
  }, []);
}

/** Each series has its own marker shape too, so it can be told apart without colour. */
function Marker({ i, x, y }: { i: number; x: number; y: number }) {
  const p = { fill: color(i), className: "stroke-card", strokeWidth: 1.5 };
  if (i === 1) return <rect x={x - 5} y={y - 5} width={10} height={10} {...p} />;
  if (i === 2) return <path d={`M${x} ${y - 6.5} L${x + 6} ${y + 5} L${x - 6} ${y + 5} Z`} {...p} />;
  if (i === 3) return <path d={`M${x} ${y - 7} L${x + 7} ${y} L${x} ${y + 7} L${x - 7} ${y} Z`} {...p} />;
  return <circle cx={x} cy={y} r={5.5} {...p} />;
}

function Legend({ names, markers }: { names: string[]; markers?: boolean }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
      {names.map((n, i) => (
        <li key={n} className="flex items-center gap-1.5">
          <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden>
            {markers ? <Marker i={i} x={8} y={8} /> : <rect x={2} y={2} width={12} height={12} rx={2} fill={color(i)} />}
          </svg>
          {n}
        </li>
      ))}
    </ul>
  );
}

function Axes({ ticks, y, unit }: { ticks: number[]; y: (v: number) => number; unit?: string }) {
  return (
    <g>
      <text x={4} y={14} className="fill-muted-foreground text-[13px]">
        {unit}
      </text>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PLOT.left} x2={W - PLOT.right} y1={y(t)} y2={y(t)} className={t === 0 ? "stroke-foreground/50" : "stroke-foreground/15"} />
          <text x={PLOT.left - 7} y={y(t) + 4.5} textAnchor="end" className="fill-muted-foreground text-[13px] tabular-nums">
            {t.toLocaleString("en-GB")}
          </text>
        </g>
      ))}
    </g>
  );
}

function CategoryLabel({ x, label, width }: { x: number; label: string; width: number }) {
  return (
    <text x={x} y={H - PLOT.bottom + 18} textAnchor="middle" className="fill-foreground text-[13px]">
      {wrap(label, width).map((l, i) => (
        <tspan key={i} x={x} dy={i ? 15 : 0}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

function LineOrBar({ data }: { data: ChartData }) {
  const names = data.headers.slice(1);
  const values = data.rows.map((r) => r.slice(1).map(Number));
  const ticks = axisTicks(Math.max(...values.flat()));
  const plotH = H - PLOT.top - PLOT.bottom;
  const y = (v: number) => H - PLOT.bottom - (v / ticks.at(-1)!) * plotH;
  const band = (W - PLOT.left - PLOT.right) / data.rows.length;
  const mid = (i: number) => PLOT.left + band * (i + 0.5);
  const bar = Math.min(34, (band * 0.76) / names.length);

  return (
    <div className="space-y-2">
      <Legend names={names} markers={data.type === "line"} />
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${data.caption} (${data.type} chart)`} className="mx-auto block w-full max-w-3xl min-w-[32rem]">
          <Axes ticks={ticks} y={y} unit={data.unit} />
          {data.rows.map((r, i) => (
            <CategoryLabel key={r[0]} x={mid(i)} label={r[0]} width={Math.max(8, Math.floor(band / 7.2))} />
          ))}
          {data.type === "line"
            ? names.map((n, s) => (
                <g key={n}>
                  <polyline points={values.map((v, i) => `${mid(i)},${y(v[s])}`).join(" ")} fill="none" stroke={color(s)} strokeWidth={2.5} strokeLinejoin="round" />
                  {values.map((v, i) => (
                    <g key={i}>
                      <title>{`${n}, ${data.rows[i][0]}: ${v[s]}`}</title>
                      <Marker i={s} x={mid(i)} y={y(v[s])} />
                    </g>
                  ))}
                </g>
              ))
            : values.map((v, i) =>
                v.map((value, s) => {
                  const x = mid(i) + (s - names.length / 2) * bar;
                  return (
                    <g key={`${i}-${s}`}>
                      <title>{`${data.rows[i][0]}, ${names[s]}: ${value}`}</title>
                      <rect x={x + 1} y={y(value)} width={bar - 2} height={Math.max(0, H - PLOT.bottom - y(value))} rx={2} fill={color(s)} />
                      <text x={x + bar / 2} y={y(value) - 5} textAnchor="middle" className="fill-foreground text-[12px] tabular-nums">
                        {value}
                      </text>
                    </g>
                  );
                }),
              )}
        </svg>
      </div>
    </div>
  );
}

function Pies({ data }: { data: ChartData }) {
  const names = data.rows.map((r) => r[0]);
  const R = 78;
  const point = (share: number, r: number) => {
    const a = (share / 100) * 2 * Math.PI - Math.PI / 2;
    return [Number((r * Math.cos(a)).toFixed(2)), Number((r * Math.sin(a)).toFixed(2))];
  };
  return (
    <div className="space-y-3">
      <Legend names={names} />
      <div className="grid gap-4 sm:grid-cols-2">
        {data.headers.slice(1).map((h, c) => {
          const parts = data.rows.map((r) => Number(r[c + 1]));
          return (
            <figure key={h} className="text-center">
              <svg viewBox="-115 -105 230 210" role="img" aria-label={`${h} (pie chart)`} className="mx-auto block w-full max-w-72">
                {parts.map((v, i) => {
                  const from = parts.slice(0, i).reduce((a, b) => a + b, 0);
                  const [x1, y1] = point(from, R);
                  const [x2, y2] = point(from + v, R);
                  const [lx, ly] = point(from + v / 2, R + 17);
                  return (
                    <g key={names[i]}>
                      <title>{`${names[i]}: ${v}%`}</title>
                      <path d={`M0 0 L${x1} ${y1} A${R} ${R} 0 ${v > 50 ? 1 : 0} 1 ${x2} ${y2} Z`} fill={color(i)} className="stroke-card" strokeWidth={2} />
                      <text x={lx} y={ly + 4.5} textAnchor="middle" className="fill-foreground text-[13px] tabular-nums">
                        {v}%
                      </text>
                    </g>
                  );
                })}
              </svg>
              <figcaption className="font-semibold">{h}</figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}

/** A line, bar or pie chart of a Writing task 1, drawn from the prompt's own numbers. */
export function PromptChart({ data }: { data: ChartData }) {
  return data.type === "pie" ? <Pies data={data} /> : <LineOrBar data={data} />;
}
