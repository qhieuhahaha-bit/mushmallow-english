import { getUnits } from "@/data";
import cast from "@/data/stories/cast.json";
import hsk1 from "@/data/stories/hsk1.json";
import hsk2 from "@/data/stories/hsk2.json";
import hsk3 from "@/data/stories/hsk3.json";
import hsk4 from "@/data/stories/hsk4.json";
import hsk5 from "@/data/stories/hsk5.json";
import hsk6 from "@/data/stories/hsk6.json";
import hsk7 from "@/data/stories/hsk7.json";
import { WORDS } from "@/data/words";
import type { HskLevel } from "@/types/content";
import type { StoryChapter, StoryOutline, StoryPart, StoryToken } from "@/types/story";

export const STORY_TITLE = "Linh và Nấm";

/** A word is `[hanzi, pinyin]`, with its meaning added where the usual one does not fit the sentence. */
type SourceToken = string | string[];

interface SourceChapter {
  /** The lesson it goes with, or the last of them. */
  order: number;
  title: SourceToken[];
  titleVi: string;
  scene: string;
  lines: { by?: string; words: SourceToken[]; vi: string }[];
  questions: { text: string; answer: string; others: string[] }[];
}

interface Source {
  level: HskLevel;
  title: string;
  summary: string;
  /** Meanings that fit this part better than the first one in the word list. */
  glossary: Record<string, string | undefined>;
  chapters: SourceChapter[];
}

/** One part for each level, one chapter for each lesson; from HSK 7 on, one for about ten lessons. */
const SOURCES: Source[] = [
  {
    level: 1,
    title: "Quyển sách của Nấm",
    summary: "Linh sang Bắc Kinh du học và gặp Nấm, chú mèo nằm trên một quyển sách không rõ của ai.",
    ...hsk1,
  },
  {
    level: 2,
    title: "Quyển sổ màu đỏ",
    summary: "Quyển sổ thứ hai toàn tranh vẽ một cô gái không có mắt. Ai đã vẽ, và cô gái đó là ai?",
    ...hsk2,
  },
  {
    level: 3,
    title: "Ba mươi lá thư",
    summary: "Hiệu sách sắp phải chuyển đi. Lúc dọn đồ, cả nhóm tìm thấy một chiếc hộp gỗ mà ông Trần không muốn mở.",
    ...hsk3,
  },
  {
    level: 4,
    title: "Một chiếc lá",
    summary: "Quyển sổ bị Nấm tha mất bỗng thành truyện mạng đông người đọc. Ai đang viết tiếp câu chuyện của Linh?",
    ...hsk4,
  },
  {
    level: 5,
    title: "Mười hai chiếc bát",
    summary:
      "Một cuốn sổ nấu ăn không tên, món cuối cùng để trống. Tìm người viết nó, cả nhóm giữ lại được một con phố.",
    ...hsk5,
  },
  {
    level: 6,
    title: "Ba cái chớp đèn",
    summary:
      "Chiếc radio cũ kể chuyện một chú rùa nhỏ rồi im bặt giữa chừng. Viên Viên bốn tuổi nhất định phải biết hồi kết.",
    ...hsk6,
  },
  {
    level: 7,
    title: "Con Nấm thứ chín",
    summary:
      "Sau bức tường hiệu sách có một căn phòng bị bỏ quên, trên tường vẽ tám chú mèo trắng đều tên Nấm. Ô thứ chín để trống.",
    ...hsk7,
  },
];

const names: Record<string, string | undefined> = cast.names;
const speakers: Record<string, { mark: string; name: string } | undefined> = cast.speakers;

/** Levels and lessons in learning order, as one number. */
const position = (level: HskLevel, order: number) => level * 1000 + order;

/** The lesson that teaches each word, extra words included; the earliest one wins. */
const TAUGHT_AT = new Map(
  SOURCES.flatMap(({ level }) => getUnits(level))
    .toReversed()
    .flatMap((unit) =>
      [...unit.words, ...unit.extra].map((word) => [word.hanzi, position(unit.level, unit.order)] as const),
    ),
);

/** WORDS runs in learning order, so the first match is the meaning taught first. */
const MEANINGS = new Map([...WORDS.values()].toReversed().map((word) => [word.hanzi, word.meaning]));

function toToken(token: SourceToken, source: Source, order: number): StoryToken {
  if (typeof token === "string") return token;
  const [hanzi = "", pinyin = "", inContext] = token;
  const meaning = inContext ?? names[hanzi] ?? source.glossary[hanzi] ?? MEANINGS.get(hanzi);
  if (meaning === undefined) throw new Error(`No meaning for ${hanzi} in HSK ${source.level}, lesson ${order}`);
  const isAhead = !names[hanzi] && (TAUGHT_AT.get(hanzi) ?? Infinity) > position(source.level, order);
  return { hanzi, pinyin, meaning, isAhead };
}

const plain = (tokens: SourceToken[]) => tokens.map((token) => (typeof token === "string" ? token : token[0])).join("");

/** Chapters are numbered through all the parts. */
const CHAPTERS = SOURCES.flatMap((source) => source.chapters.map((chapter) => ({ source, chapter }))).map(
  ({ source, chapter }, i) => {
    const outline: StoryOutline = {
      id: `hsk${source.level}-${chapter.order}`,
      number: i + 1,
      lesson: { level: source.level, order: chapter.order },
      title: plain(chapter.title),
      titleVi: chapter.titleVi,
    };
    return { source, chapter, outline };
  },
);

export const STORY_OUTLINE: StoryOutline[] = CHAPTERS.map(({ outline }) => outline);

export const STORY_PARTS: StoryPart[] = SOURCES.map(({ level, title, summary }) => ({
  level,
  title,
  summary,
  chapters: STORY_OUTLINE.filter((chapter) => chapter.lesson.level === level),
}));

export function getChapter(number: number): StoryChapter | undefined {
  const found = CHAPTERS[number - 1];
  if (!found) return undefined;
  const { source, chapter, outline } = found;
  return {
    ...outline,
    scene: chapter.scene,
    lines: chapter.lines.map(({ by, words, vi }) => ({
      ...(by !== undefined && { speaker: speakers[by] }),
      tokens: words.map((token) => toToken(token, source, chapter.order)),
      vi,
    })),
    questions: chapter.questions.map(({ text, answer, others }, i) => {
      // The right answer moves around, but stays put for a given chapter so the page can be prerendered.
      const at = (number * 2 + i) % (others.length + 1);
      return { text, answer, options: others.toSpliced(at, 0, answer) };
    }),
  };
}
