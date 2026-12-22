"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { ArrowRight, PencilLine, Play } from "lucide-react";

import { GridBox } from "@/components/chinese/grid-box";
import { useHanziWriter } from "@/components/chinese/use-hanzi-writer";
import { Button } from "@/components/ui/button";

const SIZE = 280;
const HINT_AFTER_MISSES = 3;

/** While writing, nothing on the page may show the character. */
export type WritingPhase = "watch" | "write" | "done";

/** Watch a character being written, then write it from memory. Give it a `key` so it resets with the character. */
export function WritingPad({
  character,
  phase,
  onPhase,
  onNext,
}: {
  character: string;
  phase: WritingPhase;
  onPhase: (phase: WritingPhase) => void;
  /** Go to the next character to write; left out when there is none. */
  onNext?: () => void;
}) {
  // Opened in the middle of a writing round, the character must not flash up first.
  const [hidden] = useState(phase !== "watch");
  const { box, writer, failed, dark } = useHanziWriter(character, SIZE, { hidden });
  const [attempt, setAttempt] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  const finish = useEffectEvent((total: number) => {
    setMistakes(total);
    onPhase("done");
  });

  // Also runs again after a theme change, which rebuilds the writer.
  useEffect(() => {
    if (phase !== "write") return;
    void writer.current?.hideOutline({ duration: 0 });
    void writer.current?.quiz({
      showHintAfterMisses: HINT_AFTER_MISSES,
      highlightOnComplete: true,
      onComplete: ({ totalMistakes }) => finish(totalMistakes),
    });
  }, [phase, attempt, dark, writer]);

  function watch() {
    writer.current?.cancelQuiz();
    onPhase("watch");
    void writer.current?.showOutline({ duration: 0 });
    void writer.current?.animateCharacter();
  }

  function write() {
    setAttempt((n) => n + 1);
    onPhase("write");
  }

  return (
    <div className="grid w-fit gap-3">
      {/* Without this a finger drawing a stroke would scroll the page instead. */}
      <div className={phase === "write" ? "cursor-crosshair touch-none" : undefined}>
        <GridBox
          box={box}
          character={character}
          label={phase === "write" ? "Ô viết chữ" : undefined}
          size={SIZE}
          failed={failed}
        />
      </div>
      {failed ? (
        <p className="max-w-70 text-sm text-muted-foreground">
          Chưa tải được dữ liệu nét của chữ này. Kiểm tra mạng rồi thử lại.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={watch}>
              <Play /> Xem viết
            </Button>
            <Button variant={phase === "done" && onNext ? "outline" : "default"} onClick={write}>
              <PencilLine /> {phase === "watch" ? "Tự viết" : "Viết lại"}
            </Button>
            {phase === "done" && onNext && (
              <Button autoFocus className="col-span-2" onClick={onNext}>
                Chữ tiếp theo <ArrowRight />
              </Button>
            )}
          </div>
          <p role="status" className="min-h-12 max-w-70 text-sm text-muted-foreground">
            {phase === "watch" && "Xem trước một lần, rồi bấm Tự viết để tự nhớ và vẽ từng nét vào ô trống."}
            {phase === "write" && `Vẽ từng nét theo đúng thứ tự. Sai ${HINT_AFTER_MISSES} lần sẽ có gợi ý.`}
            {phase === "done" &&
              (mistakes === 0 ? "Đúng hết, không sai nét nào!" : `Xong! Bạn vẽ sai ${mistakes} lần.`)}
          </p>
        </>
      )}
    </div>
  );
}
