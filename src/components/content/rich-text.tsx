import * as React from "react";

/**
 * Renders a tiny, safe subset of inline markup used in content files:
 * **bold** and *italic*. Everything else is plain text (no HTML is ever injected).
 */
export function parseInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold">
          {parseInline(token.slice(2, -2))}
        </strong>,
      );
    } else {
      nodes.push(
        <em key={key++} className="text-foreground/90 italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    last = index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function RichText({ text }: { text: string }) {
  return <>{parseInline(text)}</>;
}
