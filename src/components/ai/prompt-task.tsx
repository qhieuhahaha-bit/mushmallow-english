import { MapFigure } from "@/components/ielts/map-figure";
import type { PromptFile, PromptVisual } from "@/lib/content/schema";

import { PromptChart } from "./prompt-chart";

type TableData = Extract<PromptVisual, { headers: string[] }>;

function DataTable({ data, showCaption }: { data: TableData; showCaption?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table lang="en" className="w-full text-sm">
        <caption className={showCaption ? "pb-2 text-left font-medium" : "sr-only"}>{data.caption}</caption>
        <thead>
          <tr>
            {data.headers.map((h) => (
              <th key={h} scope="col" className="border-b px-3 py-2 text-left">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row[0]}>
              {row.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="border-b px-3 py-2 text-left font-normal">
                    {c}
                  </th>
                ) : (
                  <td key={i} className="border-b px-3 py-2">
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Process({ steps }: { steps: string[] }) {
  return (
    <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s} className="relative flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-soft font-semibold text-sky-ink">{i + 1}</span>
          <span>{s}</span>
          {i < steps.length - 1 && (
            <span aria-hidden className="absolute -bottom-6 left-1/2 text-muted-foreground sm:top-1/2 sm:-right-6 sm:bottom-auto sm:left-auto sm:-translate-y-1/2">
              <span className="sm:hidden">↓</span>
              <span className="hidden sm:inline">→</span>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

function Visual({ visual }: { visual: PromptVisual }) {
  if (visual.type === "table") return <DataTable data={visual} showCaption />;
  return (
    <figure lang="en" className="space-y-3 border-t pt-4">
      <figcaption className="text-center font-semibold">{visual.caption}</figcaption>
      {visual.type === "process" ? (
        <Process steps={visual.steps} />
      ) : visual.type === "maps" ? (
        <div className="space-y-4">
          {visual.maps.map((m) => (
            <MapFigure key={m.title} map={{ ...m, markers: [] }} />
          ))}
        </div>
      ) : (
        <>
          <PromptChart data={visual} />
          <details className="text-sm">
            <summary lang="vi" className="cursor-pointer text-muted-foreground">
              Xem số liệu dạng bảng (đề thi thật không có bảng này)
            </summary>
            <div className="pt-2">
              <DataTable data={visual} />
            </div>
          </details>
        </>
      )}
    </figure>
  );
}

/** The task as printed: the question, the cue card, and the data, process or maps to describe. */
export function PromptTask({ prompt }: { prompt: PromptFile }) {
  return (
    <section aria-label={`Đề bài ${prompt.task.replace("task", "Task ").replace("part", "Part ")}`} className="space-y-3 rounded-xl border bg-card p-5">
      <p lang="en" className="text-lg leading-8 whitespace-pre-wrap">
        {prompt.text}
      </p>
      {prompt.cueCard && (
        <div lang="en">
          <p className="font-medium">You should say:</p>
          <ul className="list-disc pl-6">
            {prompt.cueCard.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
      {prompt.visual && <Visual visual={prompt.visual} />}
    </section>
  );
}
