"use client";

import { useState } from "react";
import { Eraser, PencilLine } from "lucide-react";

import { GridBox } from "@/components/chinese/grid-box";
import { useHanziWriter } from "@/components/chinese/use-hanzi-writer";
import { Button } from "@/components/ui/button";
import { countChars } from "@/lib/exam";

const FIELD =
  "rounded-lg border bg-card px-3 py-2 text-xl outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60";

/** Write from memory: no outline and no hints. A finished drawing fills in the answer. */
function DrawPad({ character, onDone }: { character: string; onDone: () => void }) {
  const { box, writer, failed } = useHanziWriter(character, 220, { hidden: true });
  const [drawing, setDrawing] = useState(false);
  const start = () => {
    setDrawing(true);
    void writer.current?.quiz({ showHintAfterMisses: false, onComplete: onDone });
  };
  if (failed) return <p className="text-sm text-muted-foreground">Chưa tải được ô vẽ. Bạn hãy gõ chữ ở trên.</p>;
  return (
    <div className="grid w-fit gap-2">
      <div className="cursor-crosshair touch-none">
        <GridBox box={box} character="" label="Ô vẽ chữ" size={220} failed={false} />
      </div>
      <Button variant="outline" onClick={start}>
        {drawing ? <Eraser /> : <PencilLine />} {drawing ? "Vẽ lại" : "Bắt đầu vẽ"}
      </Button>
      <p className="max-w-56 text-sm text-muted-foreground">Vẽ đúng thứ tự nét. Nét sai sẽ biến mất.</p>
    </div>
  );
}

export function CharacterInput({
  id,
  answer,
  value,
  onChange,
}: {
  id: string;
  answer: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid justify-items-start gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={id}>Chữ cần viết</label>
        <input
          id={id}
          lang="zh-CN"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD} w-24 text-center text-2xl`}
        />
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          <PencilLine /> Vẽ thay vì gõ
        </Button>
      </div>
      {open && (
        <DrawPad
          character={answer}
          onDone={() => {
            onChange(answer);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

export function TextInput({
  label,
  value,
  minChars,
  maxChars,
  onChange,
}: {
  label: string;
  value: string;
  /** Also makes the field tall and shows the length so far. */
  minChars?: number;
  /** A short answer; also shows the length so far. */
  maxChars?: number;
  onChange: (value: string) => void;
}) {
  const limit = minChars ?? maxChars;
  return (
    <div>
      <textarea
        aria-label={label}
        lang="zh-CN"
        rows={minChars ? 8 : maxChars ? 1 : 2}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${FIELD} w-full leading-relaxed`}
      />
      {limit && (
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {countChars(value)}/{limit} chữ
        </p>
      )}
    </div>
  );
}
