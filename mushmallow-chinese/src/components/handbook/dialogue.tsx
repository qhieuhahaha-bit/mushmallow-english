"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Eye, Mic, RotateCcw, Square, Users } from "lucide-react";

import { ListenButton } from "@/components/chinese/listen-button";
import { Lines } from "@/components/handbook/lines";
import { useRecorder } from "@/components/handbook/use-recorder";
import { Button } from "@/components/ui/button";
import { recordActivity } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { speakLines, useVoiceStatus } from "@/lib/speech";
import type { HandbookExample } from "@/types/handbook";

/** The learner's turn: say the line from its translation, then compare. */
function Turn({ line, isLast, onNext }: { line: HandbookExample; isLast: boolean; onNext: () => void }) {
  const [shown, setShown] = useState(false);
  const { status, url, start, stop } = useRecorder();
  const reveal = () => {
    stop();
    setShown(true);
  };
  return (
    <div className="mt-4 rounded-lg border-2 border-primary p-4">
      <p className="font-semibold text-primary">Đến lượt bạn</p>
      {shown ? <Lines lines={[line]} className="mt-3" /> : <p className="mt-1 text-lg">“{line.vi}”</p>}
      {url && <audio controls src={url} aria-label="Bản ghi của bạn" className="mt-4 w-full max-w-md" />}
      {status === "blocked" && (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Không dùng được micro nên không ghi âm. Bạn cứ nói to rồi so với câu mẫu.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {status === "recording" ? (
          <Button variant="outline" onClick={stop}>
            <Square /> Nói xong
          </Button>
        ) : (
          <Button variant="outline" disabled={status === "starting"} onClick={() => void start()}>
            <Mic /> {url ? "Ghi âm lại" : "Ghi âm câu này"}
          </Button>
        )}
        {shown ? (
          <Button onClick={onNext}>
            {isLast ? "Kết thúc" : "Câu tiếp theo"} <ArrowRight />
          </Button>
        ) : (
          <Button onClick={reveal}>
            <Eye /> Xem câu mẫu
          </Button>
        )}
      </div>
    </div>
  );
}

function RolePlay({
  lines,
  role,
  onRestart,
  onLeave,
}: {
  lines: HandbookExample[];
  role: string;
  onRestart: () => void;
  onLeave: () => void;
}) {
  /** Index of the line the learner has to say; past the end when the talk is over. */
  const [at, setAt] = useState(() => nextTurn(lines, role, 0));
  const { speechRate } = useSettings();
  const voice = useVoiceStatus();
  const stop = useRef<(() => void) | null>(null);

  const read = (from: number, to: number) => {
    stop.current?.();
    stop.current = null;
    if (to > from && voice !== "unsupported") {
      const spoken = lines.slice(from, to).map(({ hanzi }) => ({ text: hanzi, pitch: 1 }));
      stop.current = speakLines(
        spoken,
        speechRate,
        () => {},
        () => {},
      );
    }
  };
  const readFirst = useRef(() => read(0, at));
  useEffect(() => {
    readFirst.current();
    return () => stop.current?.();
  }, []);

  const line = lines[at];
  return (
    <div className="mt-4">
      {at > 0 && <Lines lines={lines.slice(0, at)} />}
      {line ? (
        <Turn
          key={at}
          line={line}
          isLast={at + 1 === lines.length}
          onNext={() => {
            const next = nextTurn(lines, role, at + 1);
            read(at + 1, next);
            setAt(next);
          }}
        />
      ) : (
        <p role="status" className="mt-4 font-semibold">
          Xong đoạn này. Thử đổi sang vai kia nhé.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {!line && (
          <Button onClick={onRestart}>
            <RotateCcw /> Chọn vai khác
          </Button>
        )}
        <Button variant="ghost" onClick={onLeave}>
          Thoát nhập vai
        </Button>
      </div>
    </div>
  );
}

function nextTurn(lines: readonly HandbookExample[], role: string, from: number): number {
  const at = lines.findIndex((line, i) => i >= from && line.speaker === role);
  return at < 0 ? lines.length : at;
}

/** A conversation to listen to and read, or to take part in. */
export function Dialogue({ lines }: { lines: HandbookExample[] }) {
  const [mode, setMode] = useState<"read" | "choose" | { role: string }>("read");
  const roles = [...new Set(lines.flatMap((line) => line.speaker ?? []))];

  if (typeof mode === "object") {
    return (
      <RolePlay lines={lines} role={mode.role} onRestart={() => setMode("choose")} onLeave={() => setMode("read")} />
    );
  }
  return (
    <>
      {mode === "choose" ? (
        <div role="group" aria-label="Chọn vai của bạn" className="flex flex-wrap items-center gap-2">
          <span className="font-medium">Bạn đóng vai:</span>
          {roles.map((role) => (
            <Button
              key={role}
              onClick={() => {
                recordActivity();
                setMode({ role });
              }}
            >
              {role}
            </Button>
          ))}
          <Button variant="ghost" onClick={() => setMode("read")}>
            Thôi
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <ListenButton lines={lines.map(({ hanzi, speaker }) => ({ text: hanzi, speaker }))} label="Nghe cả đoạn" />
          <Button variant="outline" onClick={() => setMode("choose")}>
            <Users /> Nhập vai
          </Button>
        </div>
      )}
      <Lines lines={lines} className="mt-4" />
    </>
  );
}
