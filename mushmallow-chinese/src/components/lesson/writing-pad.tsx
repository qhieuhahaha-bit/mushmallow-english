"use client";

import { useState } from "react";
import { PencilLine, Play } from "lucide-react";

import { GridBox } from "@/components/chinese/grid-box";
import { useHanziWriter } from "@/components/chinese/use-hanzi-writer";
import { Button } from "@/components/ui/button";

const SIZE = 280;
const HINT_AFTER_MISSES = 3;

type Status = { kind: "idle" } | { kind: "writing" } | { kind: "done"; mistakes: number };

/** Watch a character being written, then write it from memory. Give it a `key` so it resets with the character. */
export function WritingPad({ character, onWritten }: { character: string; onWritten: () => void }) {
  const { box, writer, failed } = useHanziWriter(character, SIZE);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function watch() {
    writer.current?.cancelQuiz();
    setStatus({ kind: "idle" });
    void writer.current?.showOutline({ duration: 0 });
    void writer.current?.animateCharacter();
  }

  function write() {
    setStatus({ kind: "writing" });
    // Written from memory: the grid stays empty until a stroke is right.
    void writer.current?.hideOutline({ duration: 0 });
    void writer.current?.quiz({
      showHintAfterMisses: HINT_AFTER_MISSES,
      highlightOnComplete: true,
      onComplete: ({ totalMistakes }) => {
        setStatus({ kind: "done", mistakes: totalMistakes });
        onWritten();
      },
    });
  }

  return (
    <div className="grid w-fit gap-3">
      {/* Without this a finger drawing a stroke would scroll the page instead. */}
      <div className={status.kind === "writing" ? "cursor-crosshair touch-none" : undefined}>
        <GridBox box={box} character={character} size={SIZE} failed={failed} />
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
            <Button onClick={write}>
              <PencilLine /> {status.kind === "idle" ? "Tự viết" : "Viết lại"}
            </Button>
          </div>
          <p role="status" className="min-h-12 max-w-70 text-sm text-muted-foreground">
            {status.kind === "idle" && "Xem trước một lần, rồi bấm Tự viết để tự nhớ và vẽ từng nét vào ô trống."}
            {status.kind === "writing" && `Vẽ từng nét theo đúng thứ tự. Sai ${HINT_AFTER_MISSES} lần sẽ có gợi ý.`}
            {status.kind === "done" &&
              (status.mistakes === 0 ? "Đúng hết, không sai nét nào!" : `Xong! Bạn vẽ sai ${status.mistakes} lần.`)}
          </p>
        </>
      )}
    </div>
  );
}
