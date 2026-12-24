import { Fragment } from "react";

import { SpeakButton } from "@/components/vocab/speak-button";
import { Badge } from "@/components/ui/badge";

import { RichText } from "./rich-text";

export interface ExampleProps {
  en: string;
  vi: string;
  highlight?: string[];
  analysis?: { part: string; role: string; note?: string }[];
  comment?: string;
}

/** Wraps each highlighted phrase of the English sentence in <mark>. */
export function highlightPhrases(sentence: string, phrases: string[]): React.ReactNode[] {
  const wanted = phrases.filter(Boolean);
  if (wanted.length === 0) return [sentence];
  const escaped = wanted.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = sentence.split(new RegExp(`(${escaped.join("|")})`, "g"));
  return parts.map((part, i) =>
    wanted.includes(part) ? (
      <mark key={i} className="rounded bg-butter px-0.5 text-[#2f2a26]">
        {part}
      </mark>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function ExampleCard({ en, vi, highlight = [], analysis = [], comment }: ExampleProps) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-start gap-1">
        <p lang="en" className="flex-1 text-[1.05rem] leading-relaxed font-medium">
          {highlightPhrases(en, highlight)}
        </p>
        <SpeakButton text={en} label="Nghe câu" className="-mt-0.5 shrink-0" />
      </div>
      <p lang="vi" className="mt-1 leading-relaxed text-muted-foreground">
        {vi}
      </p>
      {analysis.length > 0 && (
        <div className="mt-3 space-y-2 border-t pt-3">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Phân tích</p>
          <ul className="space-y-2">
            {analysis.map((a) => (
              <li key={a.part} className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-3">
                <div>
                  <span lang="en" className="font-medium">
                    {a.part}
                  </span>
                  {a.note && <p className="text-sm text-muted-foreground">{a.note}</p>}
                </div>
                <Badge variant="sky" className="sm:justify-self-end">
                  {a.role}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
      {comment && <p className="mt-3 rounded-lg bg-sage-soft px-3 py-2 text-sm text-sage-ink"><RichText text={comment} /></p>}
    </div>
  );
}
