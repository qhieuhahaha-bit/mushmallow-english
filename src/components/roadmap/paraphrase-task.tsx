"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";

/** Rewrite a sentence, then compare with a sample. Self-checked: many answers are right. */
export function ParaphraseTask({ items }: { items: { en: string; sample: string; noteVi: string }[] }) {
  return (
    <div className="space-y-5">
      <p className="text-muted-foreground">
        Viết lại mỗi câu bằng cách khác mà vẫn giữ nghĩa, rồi so với câu mẫu. Có nhiều cách đúng, nên phần này bạn tự
        đối chiếu, máy không chấm.
      </p>
      {items.map((item, i) => (
        <Item key={item.en} n={i + 1} {...item} />
      ))}
    </div>
  );
}

function Item({ n, en, sample, noteVi }: { n: number; en: string; sample: string; noteVi: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <div className="space-y-2 rounded-xl border bg-card p-4">
      <label htmlFor={id} className="block font-medium">
        {n}. <span lang="en">{en}</span>
      </label>
      <textarea
        id={id}
        lang="en"
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        className="w-full rounded-lg border bg-card p-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      {shown ? (
        <div className="rounded-lg bg-sage-soft px-4 py-3">
          <p>
            <span className="font-semibold text-sage-ink">Câu mẫu: </span>
            <span lang="en" className="font-medium">
              {sample}
            </span>
          </p>
          <p className="text-sm">{noteVi}</p>
        </div>
      ) : (
        <Button variant="outline" size="sm" disabled={!text.trim()} onClick={() => setShown(true)}>
          Xem câu mẫu
        </Button>
      )}
    </div>
  );
}
