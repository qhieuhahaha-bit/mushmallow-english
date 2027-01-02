import type { StoryToken } from "@/types/story";

const CLOSES = /^[。，、；：？！…—”’》）]/;
const OPENS = /[“‘《（]$/;

/**
 * Groups the tokens that must share a row: a word with the marks around it. Otherwise a comma can wrap
 * to the start of a row, or an opening quote stay behind at the end of one.
 */
export function toChunks(tokens: readonly StoryToken[]): { token: StoryToken; i: number }[][] {
  const chunks: { token: StoryToken; i: number }[][] = [];
  let isOpen = false;
  tokens.forEach((token, i) => {
    const mark = typeof token === "string" ? token : "";
    const last = chunks.at(-1);
    if (last && (isOpen || CLOSES.test(mark))) last.push({ token, i });
    else chunks.push([{ token, i }]);
    isOpen = OPENS.test(mark);
  });
  return chunks;
}
