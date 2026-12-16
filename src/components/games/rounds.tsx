"use client";

import { useRef, useState } from "react";
import { Check, Volume2, X } from "lucide-react";

import { useSpeak, useSpeechSupported } from "@/components/vocab/speak-button";
import { Button } from "@/components/ui/button";
import { normalizeAnswer } from "@/lib/games/builders";
import type { GameWord, Round } from "@/lib/games/types";
import { cn } from "@/lib/utils";

/** What a round reports: how many answers were right out of how many it held. */
export type Outcome = { correct: number; total: number };
type Props<K extends Round["kind"]> = {
  round: Extract<Round, { kind: K }>;
  onDone: (o: Outcome) => void;
  /** Race mode: move on by itself instead of waiting for "Tiếp". */
  auto?: boolean;
};

const card = "rounded-2xl border bg-card p-5 sm:p-6 space-y-4";

/** A listen button that does not put the answer in its accessible name. */
function ListenButton({ text, label = "Nghe lại" }: { text: string; label?: string }) {
  const supported = useSpeechSupported();
  const { playing, play } = useSpeak();
  if (!supported)
    return (
      <p className="text-sm text-muted-foreground">
        Trình duyệt này chưa đọc được tiếng Anh. Hãy dùng Chrome, Edge hoặc Safari.
      </p>
    );
  return (
    <Button type="button" variant="sky" onClick={() => play(text)} className={cn(playing && "animate-pulse")}>
      <Volume2 aria-hidden /> {label}
    </Button>
  );
}

function NextBar({ show, onNext, last }: { show: boolean; onNext: () => void; last: boolean }) {
  if (!show) return null;
  return (
    <div className="sticky bottom-20 z-20 flex justify-end md:bottom-4">
      <Button type="button" onClick={onNext} autoFocus>
        {last ? "Xem kết quả" : "Tiếp"}
      </Button>
    </div>
  );
}

export function CardRound({ round, onDone }: Props<"card">) {
  const [flipped, setFlipped] = useState(false);
  const w: GameWord = round.word;
  return (
    <div className={card}>
      <div className="min-h-40 rounded-xl bg-butter-soft p-5 text-center text-butter-ink">
        {flipped ? (
          <div className="space-y-2">
            <p className="text-2xl font-semibold">{w.meaningVi}</p>
            {w.exampleEn && (
              <p className="text-sm">
                <span lang="en">{w.exampleEn}</span>
                <br />
                {w.exampleVi}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <p lang="en" className="font-serif text-3xl font-semibold">
              {w.headword}
            </p>
            <p className="text-sm">{[w.ipa, w.pos].filter(Boolean).join(" · ")}</p>
            <ListenButton text={w.headword} label="Nghe từ" />
          </div>
        )}
      </div>
      {!flipped ? (
        <Button type="button" className="w-full" onClick={() => setFlipped(true)}>
          Lật thẻ
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Button type="button" variant="blush" onClick={() => onDone({ correct: 0, total: 1 })}>
            <X aria-hidden /> Chưa nhớ
          </Button>
          <Button type="button" variant="sage" onClick={() => onDone({ correct: 1, total: 1 })}>
            <Check aria-hidden /> Đã nhớ
          </Button>
        </div>
      )}
    </div>
  );
}

export function ChoiceRound({ round, onDone, auto, last }: Props<"choice"> & { last: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const done = picked !== null;
  const right = picked === round.answer;
  const pick = (o: string) => {
    if (done) return;
    setPicked(o);
    if (auto)
      setTimeout(() => onDone({ correct: o === round.answer ? 1 : 0, total: 1 }), o === round.answer ? 350 : 900);
  };
  return (
    <div className={card}>
      <div className="space-y-2">
        {round.listen ? (
          <>
            <p className="font-medium">{round.prompt}</p>
            {round.speak && <ListenButton text={round.speak} />}
          </>
        ) : (
          <>
            <p
              lang={round.promptLang}
              className={cn("text-xl font-semibold", round.promptLang === "en" && "font-serif")}
            >
              {round.prompt}
            </p>
            {round.sub && <p className="text-sm text-muted-foreground">{round.sub}</p>}
            {round.speak && <ListenButton text={round.speak} label="Nghe" />}
          </>
        )}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {round.options.map((o) => {
          const isAnswer = done && o === round.answer;
          const isWrong = done && o === picked && !right;
          return (
            <li key={o}>
              <button
                type="button"
                lang={round.optionLang}
                disabled={done}
                onClick={() => pick(o)}
                aria-pressed={picked === o}
                className={cn(
                  "w-full rounded-xl border bg-card px-4 py-3 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  !done && "hover:bg-accent",
                  isAnswer && "border-sage bg-sage-soft text-sage-ink",
                  isWrong && "border-blush bg-blush-soft text-blush-ink",
                )}
              >
                {o}
                {isAnswer && <span className="sr-only"> (đáp án đúng)</span>}
                {isWrong && <span className="sr-only"> (chưa đúng)</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {done && !auto && (
        <p role="status" className={cn("text-sm", right ? "text-sage-ink" : "text-blush-ink")}>
          <strong>{right ? "Chính xác!" : `Chưa đúng. Đáp án: ${round.answer}`}</strong>
          {round.explain && <> {round.explain}</>}
        </p>
      )}
      {!auto && <NextBar show={done} last={last} onNext={() => onDone({ correct: right ? 1 : 0, total: 1 })} />}
    </div>
  );
}

export function TypeRound({ round, onDone, last }: Props<"type"> & { last: boolean }) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const check = () => {
    if (checked !== null || !value.trim()) return;
    setChecked(round.answers.some((a) => normalizeAnswer(a) === normalizeAnswer(value)));
  };
  return (
    <div className={card}>
      <div className="space-y-2">
        {round.speak ? (
          <>
            <p className="font-medium">{round.prompt}</p>
            <ListenButton text={round.speak} />
          </>
        ) : (
          <p lang="en" className="font-serif text-3xl font-semibold tracking-[0.2em]">
            {round.prompt}
          </p>
        )}
        {round.sub && <p className="text-sm text-muted-foreground">{round.sub}</p>}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <input
          lang="en"
          aria-label="Câu trả lời của bạn"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={checked !== null}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="h-10 min-w-0 flex-1 rounded-lg border bg-card px-3 text-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <Button type="submit" disabled={checked !== null || !value.trim()}>
          Kiểm tra
        </Button>
      </form>
      {checked !== null && (
        <p role="status" className={cn("text-sm", checked ? "text-sage-ink" : "text-blush-ink")}>
          <strong>{checked ? "Chính xác!" : `Chưa đúng. Đáp án: ${round.answers[0]}`}</strong>
          {round.explain && <> {round.explain}</>}
        </p>
      )}
      <NextBar show={checked !== null} last={last} onNext={() => onDone({ correct: checked ? 1 : 0, total: 1 })} />
    </div>
  );
}

export function OrderRound({ round, onDone, last }: Props<"order"> & { last: boolean }) {
  // Words are tracked by position so a repeated word can be used twice.
  const [placed, setPlaced] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const sentence = placed.map((i) => round.words[i]).join(" ");
  return (
    <div className={card}>
      <div className="space-y-1">
        <p className="font-medium">Xếp các từ thành câu có nghĩa:</p>
        <p className="text-lg font-semibold">{round.prompt}</p>
      </div>
      <div
        lang="en"
        aria-label="Câu của bạn"
        className="flex min-h-14 flex-wrap gap-2 rounded-xl border border-dashed bg-muted/40 p-3"
      >
        {placed.map((i, n) => (
          <Button
            key={`${i}-${n}`}
            type="button"
            size="sm"
            variant="sky"
            disabled={checked !== null}
            onClick={() => setPlaced(placed.filter((_, k) => k !== n))}
          >
            {round.words[i]}
          </Button>
        ))}
      </div>
      <div lang="en" className="flex flex-wrap gap-2">
        {round.words.map((w, i) => (
          <Button
            key={i}
            type="button"
            size="sm"
            variant="outline"
            disabled={placed.includes(i) || checked !== null}
            onClick={() => setPlaced([...placed, i])}
          >
            {w}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={checked !== null || placed.length !== round.words.length}
          onClick={() => setChecked(sentence === round.answer)}
        >
          Kiểm tra
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={checked !== null || placed.length === 0}
          onClick={() => setPlaced([])}
        >
          Xếp lại
        </Button>
      </div>
      {checked !== null && (
        <p role="status" className={cn("text-sm", checked ? "text-sage-ink" : "text-blush-ink")}>
          <strong>{checked ? "Chính xác!" : "Chưa đúng. Câu đúng: "}</strong>
          {!checked && <span lang="en">{round.answer}</span>} {round.explain}
        </p>
      )}
      <NextBar show={checked !== null} last={last} onNext={() => onDone({ correct: checked ? 1 : 0, total: 1 })} />
    </div>
  );
}

export function MatchRound({ round, onDone, last }: Props<"match"> & { last: boolean }) {
  const [shuffledVi] = useState(() => [...round.pairs].sort((a, b) => a.vi.localeCompare(b.vi, "vi")));
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [slipped, setSlipped] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const finished = matched.length === round.pairs.length;
  const pickVi = (vi: string, en: string) => {
    if (!selected || matched.includes(en)) return;
    if (selected === en) {
      setMatched([...matched, en]);
    } else {
      setSlipped([...new Set([...slipped, selected, en])]);
      setWrongFlash(vi);
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setWrongFlash(null), 600);
    }
    setSelected(null);
  };
  return (
    <div className={card}>
      <p className="font-medium">Chọn một từ tiếng Anh, rồi chọn nghĩa tiếng Việt của nó.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <ul className="space-y-2" aria-label="Từ tiếng Anh">
          {round.pairs.map((p) => (
            <li key={p.en}>
              <Button
                type="button"
                lang="en"
                variant={matched.includes(p.en) ? "sage" : selected === p.en ? "sky" : "outline"}
                className="w-full justify-start"
                disabled={matched.includes(p.en)}
                aria-pressed={selected === p.en}
                onClick={() => setSelected(p.en)}
              >
                {p.en}
              </Button>
            </li>
          ))}
        </ul>
        <ul className="space-y-2" aria-label="Nghĩa tiếng Việt">
          {shuffledVi.map((p) => (
            <li key={p.vi}>
              <Button
                type="button"
                variant={matched.includes(p.en) ? "sage" : wrongFlash === p.vi ? "blush" : "outline"}
                className="h-auto w-full justify-start py-2 text-left whitespace-normal"
                disabled={matched.includes(p.en) || !selected}
                onClick={() => pickVi(p.vi, p.en)}
              >
                {p.vi}
              </Button>
            </li>
          ))}
        </ul>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        Đã nối {matched.length}/{round.pairs.length} cặp{slipped.length ? " · có cặp bạn từng nối nhầm" : ""}
      </p>
      <NextBar
        show={finished}
        last={last}
        onNext={() =>
          onDone({ correct: round.pairs.filter((p) => !slipped.includes(p.en)).length, total: round.pairs.length })
        }
      />
    </div>
  );
}
