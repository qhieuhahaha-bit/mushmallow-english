export interface CharacterStrokes {
  /** SVG outlines in writing order, on a 1024 unit grid with the y axis pointing up. */
  strokes: string[];
  medians: number[][][];
}

/** Load stroke data copied into public/strokes by scripts/sync-strokes.mjs. */
export async function loadStrokes(character: string): Promise<CharacterStrokes> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/strokes/${character.codePointAt(0)?.toString(16)}.json`,
  );
  if (!response.ok) throw new Error(`No stroke data for ${character}`);
  return response.json();
}
