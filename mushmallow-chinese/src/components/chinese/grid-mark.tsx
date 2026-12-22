import { GridLines } from "@/components/chinese/grid-lines";
import { cn } from "@/lib/utils";

/** A character on the 米字格 grid that Chinese children use to practise handwriting. */
export function GridMark({ char, className }: { char: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("size-14 shrink-0 text-primary", className)} aria-hidden>
      <rect x="1.5" y="1.5" width="97" height="97" rx="6" className="fill-card stroke-current" strokeWidth="3" />
      <GridLines />
      <text
        x="50"
        y="52"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-foreground font-zh font-medium"
        fontSize="66"
      >
        {char}
      </text>
    </svg>
  );
}
