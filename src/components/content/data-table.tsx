import { RichText } from "./rich-text";

export function DataTable({ caption, headers, rows }: { caption?: string; headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full border-collapse text-sm">
        {caption && (
          <caption className="px-4 pt-3 pb-1 text-left text-sm font-medium text-muted-foreground">{caption}</caption>
        )}
        <thead>
          <tr className="bg-sky-soft text-sky-ink">
            {headers.map((h) => (
              <th key={h} scope="col" className="px-4 py-2.5 text-left font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-2.5 align-top leading-relaxed">
                  <RichText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
