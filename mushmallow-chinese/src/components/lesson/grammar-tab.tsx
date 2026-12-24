import { TriangleAlert } from "lucide-react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import type { GrammarPoint } from "@/types/content";

export function GrammarTab({ points }: { points: GrammarPoint[] }) {
  return (
    <div className="grid gap-6">
      {points.map((point) => (
        <article key={point.id} className="rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="text-xl font-semibold">{point.title}</h2>
          <p className="my-4 rounded-lg bg-secondary px-4 py-3 text-lg font-semibold text-secondary-foreground">
            {point.structure}
          </p>
          <p className="max-w-prose">{point.explanation}</p>
          {point.pitfall && (
            <p className="mt-3 flex max-w-prose gap-2">
              <TriangleAlert className="mt-1 size-4 shrink-0 text-seal" aria-label="Dễ sai:" />
              {point.pitfall}
            </p>
          )}
          <ul className="mt-6 grid gap-5 border-t pt-5">
            {point.examples.map((example) => (
              <li key={example.hanzi}>
                <ChineseSentence sentence={example} />
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
