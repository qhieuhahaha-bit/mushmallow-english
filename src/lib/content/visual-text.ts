import type { PromptVisual } from "./schema";

/** A Writing task 1 visual in words, for the AI that marks the answer. */
export function visualText(v: PromptVisual): string {
  if (v.type === "process") return `Process: ${v.caption}\n${v.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
  if (v.type === "maps") return `Two maps: ${v.caption}\n${v.maps.map((m) => `${m.title}: ${m.description}`).join("\n")}`;
  const kind = v.type === "table" ? "Table" : `${v.type[0].toUpperCase()}${v.type.slice(1)} chart`;
  return `${kind}: ${v.caption}${v.unit ? ` (${v.unit})` : ""}\n${[v.headers, ...v.rows].map((r) => r.join(" | ")).join("\n")}`;
}
