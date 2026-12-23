import { getUnits } from "@/data";
import story from "@/data/stories/hsk1.json";
import { WORDS } from "@/data/words";
import type { StoryChapter, StoryOutline, StoryToken } from "@/types/story";

/** The story that goes with HSK 1: one chapter for each lesson. */
export const STORY_TITLE = "Quyển sách của Nấm";

const names: Record<string, string | undefined> = story.names;
/** Meanings that fit the story better than the first one in the word list. */
const glossary: Record<string, string | undefined> = story.glossary;
const cast: Record<string, { mark: string; name: string } | undefined> = story.cast;

/** The lesson of HSK 1 that teaches each word, extra words included. */
const TAUGHT_IN = new Map(
  getUnits(1)
    .toReversed()
    .flatMap((unit) => [...unit.words, ...unit.extra].map((word) => [word.hanzi, unit.order] as const)),
);

/** WORDS runs in learning order, so the first match is the meaning taught first. */
const MEANINGS = new Map([...WORDS.values()].toReversed().map((word) => [word.hanzi, word.meaning]));

function toToken(token: string | string[], order: number): StoryToken {
  if (typeof token === "string") return token;
  const [hanzi = "", pinyin = ""] = token;
  const meaning = names[hanzi] ?? glossary[hanzi] ?? MEANINGS.get(hanzi);
  if (meaning === undefined) throw new Error(`No meaning for ${hanzi} in chapter ${order}`);
  return { hanzi, pinyin, meaning, isAhead: !names[hanzi] && (TAUGHT_IN.get(hanzi) ?? Infinity) > order };
}

const plain = (tokens: (string | string[])[]) =>
  tokens.map((token) => (typeof token === "string" ? token : token[0])).join("");

const outline = ({ order, title, titleVi }: (typeof story.chapters)[number]): StoryOutline => ({
  id: `hsk1-${order}`,
  order,
  title: plain(title),
  titleVi,
});

export const STORY_OUTLINE: StoryOutline[] = story.chapters.map(outline);

export function getChapter(order: number): StoryChapter | undefined {
  const chapter = story.chapters.find((c) => c.order === order);
  return (
    chapter && {
      ...outline(chapter),
      scene: chapter.scene,
      lines: chapter.lines.map(({ by, words, vi }) => ({
        ...(by !== undefined && { speaker: cast[by] }),
        tokens: words.map((token) => toToken(token, order)),
        vi,
      })),
      questions: chapter.questions.map(({ text, answer, others }, i) => {
        // The right answer moves around, but stays put for a given chapter so the page can be prerendered.
        const at = (order * 2 + i) % (others.length + 1);
        return { text, answer, options: others.toSpliced(at, 0, answer) };
      }),
    }
  );
}
