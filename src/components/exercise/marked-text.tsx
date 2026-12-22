import { Fragment } from "react";

/**
 * Question text helpers:
 * - [[a]] marks the letters to compare in a pronunciation question (underlined);
 * - ___ is a gap, drawn as a line.
 */
export function MarkedText({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\]|_{3,})/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("[[") && part.endsWith("]]")) {
          return (
            <span key={i} className="font-semibold underline decoration-2 underline-offset-4">
              {part.slice(2, -2)}
            </span>
          );
        }
        if (/^_{3,}$/.test(part)) {
          return (
            <span role="img" key={i} aria-label="chỗ trống" className="mx-0.5 inline-block w-14 border-b-2 border-foreground/50" />
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

/** Plain text for screen readers and comparisons: "c[[a]]t" → "cat". */
export function unmark(text: string) {
  return text.replace(/\[\[([^\]]+)\]\]/g, "$1");
}
