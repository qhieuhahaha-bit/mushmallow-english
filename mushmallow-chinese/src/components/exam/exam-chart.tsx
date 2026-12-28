import type { ExamChart as Chart } from "@/types/exam";

/** Shades of one colour, for up to two values that are named beside their bars. */
const SHADES = ["bg-primary/45", "bg-primary"];

/** A bar chart that is also its own data table. */
export function ExamChart({ chart }: { chart: Chart }) {
  const max = Math.max(...chart.rows.flatMap((row) => row.values));
  return (
    <table lang="zh-CN" className="w-full max-w-2xl border-separate border-spacing-y-1 rounded-lg border p-3 text-left sm:p-4">
      <caption className="mb-2 text-lg font-semibold">{chart.title.hanzi}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">项目</th>
          <th scope="col">类别</th>
          <th scope="col">数值</th>
        </tr>
      </thead>
      {chart.rows.map((row) => (
        <tbody key={row.label.hanzi} className="[&>tr:last-child>*]:pb-4">
          {row.values.map((value, i) => (
            <tr key={i}>
              {i === 0 && (
                <th scope="rowgroup" rowSpan={row.values.length} className="pr-3 pb-4 font-medium whitespace-nowrap">
                  {row.label.hanzi}
                </th>
              )}
              <th scope="row" className="pr-2 text-sm whitespace-nowrap font-normal text-muted-foreground tabular-nums">
                {chart.series[i]}
              </th>
              <td className="w-full">
                <span className="flex items-center gap-2 pr-14">
                  <span
                    aria-hidden
                    className={`h-4 shrink-0 rounded-r ${SHADES[i] ?? ""}`}
                    style={{ width: `${(value / max) * 100}%` }}
                  />
                  <span className="-mr-14 tabular-nums">
                    {value}
                    {chart.unit}
                  </span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
