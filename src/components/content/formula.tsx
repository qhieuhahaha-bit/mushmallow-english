import { Fragment } from "react";
import { Sigma } from "lucide-react";

export interface FormulaRow {
  label: string;
  parts: string[];
  note?: string;
}

/** A sentence pattern shown as coloured chips joined by "+", e.g. S + V(s/es) + O. */
export function Formula({ title, rows }: { title?: string; rows: FormulaRow[] }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-lavender bg-lavender-soft">
      <figcaption className="flex items-center gap-2 border-b border-lavender/70 px-4 py-2 text-sm font-semibold text-lavender-ink">
        <Sigma className="size-4" aria-hidden />
        {title ?? "Công thức"}
      </figcaption>
      <div className="divide-y divide-lavender/60">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-2 px-4 py-3 sm:grid-cols-[9.5rem_1fr] sm:items-center">
            <div className="text-sm font-medium text-lavender-ink">{row.label}</div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5" aria-label={row.parts.join(" + ")}>
                {row.parts.map((part, i) => (
                  <Fragment key={`${part}-${i}`}>
                    {i > 0 && (
                      <span className="font-semibold text-lavender-ink/70" aria-hidden>
                        +
                      </span>
                    )}
                    <span className="rounded-md border border-lavender bg-card px-2 py-0.5 text-[0.95rem] font-semibold text-foreground">
                      {part}
                    </span>
                  </Fragment>
                ))}
              </div>
              {row.note && <p className="mt-1.5 text-sm text-muted-foreground">{row.note}</p>}
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
