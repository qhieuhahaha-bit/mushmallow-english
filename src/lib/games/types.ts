/** The ten games, in the order the hub lists them. */
export const GAMES = [
  {
    slug: "flashcards",
    title: "Flashcards",
    desc: "Lật thẻ, tự đánh giá nhớ hay chưa nhớ",
    needs: "words",
    tone: "butter",
  },
  {
    slug: "word-matching",
    title: "Word Matching",
    desc: "Nối từ tiếng Anh với nghĩa tiếng Việt",
    needs: "words",
    tone: "sky",
  },
  {
    slug: "multiple-choice",
    title: "Multiple Choice",
    desc: "Chọn nghĩa đúng, hai chiều Anh ↔ Việt",
    needs: "words",
    tone: "sage",
  },
  {
    slug: "fill-in-the-blanks",
    title: "Fill in the Blanks",
    desc: "Chọn từ điền vào câu ví dụ",
    needs: "words",
    tone: "blush",
  },
  {
    slug: "sentence-building",
    title: "Sentence Building",
    desc: "Xếp các từ thành câu hoàn chỉnh",
    needs: "words",
    tone: "lavender",
  },
  {
    slug: "word-scramble",
    title: "Word Scramble",
    desc: "Sắp lại các chữ cái thành từ đúng",
    needs: "words",
    tone: "butter",
  },
  {
    slug: "spelling-challenge",
    title: "Spelling Challenge",
    desc: "Nghe từ rồi gõ đúng chính tả",
    needs: "words",
    tone: "sky",
  },
  {
    slug: "grammar-challenge",
    title: "Grammar Challenge",
    desc: "Câu ngữ pháp trắc nghiệm có giải thích",
    needs: "questions",
    tone: "sage",
  },
  {
    slug: "listening-quiz",
    title: "Listening Quiz",
    desc: "Nghe từ và chọn nghĩa đúng",
    needs: "words",
    tone: "blush",
  },
  {
    slug: "vocabulary-race",
    title: "Vocabulary Race",
    desc: "60 giây, trả lời được bao nhiêu từ?",
    needs: "words",
    tone: "lavender",
  },
] as const;
export type GameSlug = (typeof GAMES)[number]["slug"];
export const gameBySlug = (slug: string) => GAMES.find((g) => g.slug === slug) ?? null;

/** A word, collocation or phrasal verb as the games see it. */
export interface GameWord {
  headword: string;
  pos: string;
  kind: "word" | "collocation" | "phrasal_verb" | "idiom";
  ipa: string | null;
  meaningVi: string;
  exampleEn: string | null;
  exampleVi: string | null;
}

/** A multiple-choice grammar question from the exercise bank. */
export interface GameQuestion {
  key: string;
  prompt: string;
  options: string[];
  answer: string;
  explanationVi: string;
}

export interface GamePool {
  words: GameWord[];
  questions: GameQuestion[];
}

/** One screen of a game. `count` is how many answers it adds to the score. */
export type Round =
  | { kind: "card"; id: string; word: GameWord }
  | { kind: "match"; id: string; pairs: { en: string; vi: string }[] }
  | {
      kind: "choice";
      id: string;
      prompt: string;
      /** Shown under the prompt: IPA, part of speech, or the sentence translation. */
      sub?: string;
      /** English to read aloud (the prompt itself is hidden when `listen` is set). */
      speak?: string;
      listen?: boolean;
      /** The prompt, the sentence and the options are English; drives lang="en". */
      promptLang: "en" | "vi";
      optionLang: "en" | "vi";
      options: string[];
      answer: string;
      explain?: string;
    }
  | { kind: "type"; id: string; prompt: string; sub?: string; speak?: string; answers: string[]; explain?: string }
  | { kind: "order"; id: string; prompt: string; words: string[]; answer: string; explain?: string };

export const roundCount = (r: Round) => (r.kind === "match" ? r.pairs.length : 1);
