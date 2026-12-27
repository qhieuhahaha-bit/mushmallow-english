import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { cn } from "@/lib/utils";
import type { HandbookExample } from "@/types/handbook";

/** Sentences one under the other, with the name of whoever says them. */
export function Lines({ lines, className }: { lines: HandbookExample[]; className?: string }) {
  return (
    <ul className={cn("grid gap-4", className)}>
      {lines.map((line) => (
        <li key={line.hanzi}>
          {line.speaker && <p className="ml-13 text-sm font-medium text-muted-foreground">{line.speaker}</p>}
          <ChineseSentence sentence={line} />
        </li>
      ))}
    </ul>
  );
}
