"use client";

import { useState } from "react";
import { Languages } from "lucide-react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { ListenButton } from "@/components/chinese/listen-button";
import { Button } from "@/components/ui/button";
import type { Sentence } from "@/types/content";

/** A short text to read; the translation stays hidden until asked for. */
export function Reading({ sentences }: { sentences: Sentence[] }) {
  const [showVi, setShowVi] = useState(false);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <ListenButton lines={sentences.map(({ hanzi }) => ({ text: hanzi }))} label="Nghe cả bài" />
        <Button variant="outline" aria-pressed={showVi} onClick={() => setShowVi(!showVi)}>
          <Languages /> {showVi ? "Ẩn bản dịch" : "Hiện bản dịch"}
        </Button>
      </div>
      <ul className="mt-4 grid gap-4">
        {sentences.map((sentence) => (
          <li key={sentence.hanzi}>
            <ChineseSentence sentence={sentence} hideVi={!showVi} />
          </li>
        ))}
      </ul>
    </>
  );
}
