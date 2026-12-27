"use client";

import { Fragment, useEffect, useState } from "react";

import icons from "@/data/exams/icons.json";
import { loadStrokes } from "@/lib/strokes";
import { cn } from "@/lib/utils";
import type { ExamGlyph, ExamLine, ExamOption, ExamScene, ExamText } from "@/types/exam";

export const isScene = (option: ExamOption): option is ExamScene => "icons" in option;

export const optionLetter = (index: number) => String.fromCharCode(65 + index);

/** An illustration put together from emoji drawings. */
export function Scene({ scene, className }: { scene: ExamScene; className?: string }) {
  return (
    <span role="img" aria-label={scene.alt} className={cn("flex items-center justify-center", className)}>
      {scene.icons.map((name, i) => (
        <svg
          key={i}
          viewBox="0 0 32 32"
          aria-hidden
          className={cn("h-full min-w-0 shrink", i > 0 && "-ml-1")}
          dangerouslySetInnerHTML={{ __html: (icons as Record<string, string>)[name] ?? "" }}
        />
      ))}
    </span>
  );
}

/** Pictures of a story, numbered in order. */
export function SceneStrip({ scenes }: { scenes: ExamScene[] }) {
  return (
    <ol className="grid max-w-xl grid-cols-2 gap-2 sm:gap-3">
      {scenes.map((scene, i) => (
        <li key={i} className="grid grid-cols-1 gap-1 rounded-lg border bg-background p-3">
          <span className="font-semibold tabular-nums">{i + 1}</span>
          <Scene scene={scene} className="h-16 w-full sm:h-24" />
        </li>
      ))}
    </ol>
  );
}

function Blank({ children }: { children?: React.ReactNode }) {
  return (
    <span className="mx-1 inline-block min-w-14 border-b-2 border-primary px-1 text-center text-base text-primary">
      {children ?? <span className="sr-only">chỗ trống</span>}
    </span>
  );
}

/** Chinese text with its blanks drawn. `blanks` is what to print inside them, such as a question number. */
export function Hanzi({ text, blanks = [] }: { text: string; blanks?: React.ReactNode[] }) {
  return text
    .split(/(\{\d?\})/)
    .map((piece, i) => (
      <Fragment key={i}>
        {/^\{\d?\}$/.test(piece) ? <Blank>{blanks[Number(piece.slice(1, -1))]}</Blank> : piece}
      </Fragment>
    ));
}

/** Printed text; at HSK 1–2 the pinyin stands above it, as on the paper. */
export function PrintedText({
  text,
  blanks,
  className,
}: {
  text: Pick<ExamText, "hanzi" | "pinyin">;
  blanks?: React.ReactNode[];
  className?: string;
}) {
  return (
    <span className={cn("block", className)}>
      {text.pinyin && (
        <span lang="zh-Latn-pinyin" className="block text-sm text-muted-foreground">
          {text.pinyin.replace(/\{\d?\}/g, "____")}
        </span>
      )}
      <span lang="zh-CN" className="block text-xl leading-relaxed">
        <Hanzi text={text.hanzi} blanks={blanks} />
      </span>
    </span>
  );
}

export function PrintedLines({ lines, blanks }: { lines: ExamLine[]; blanks?: React.ReactNode[] }) {
  return (
    <div className="grid gap-2">
      {lines.map((line, i) => (
        <div key={i} className={cn("flex gap-2", line.who === "问" && "font-semibold")}>
          {line.who && (
            <span lang="zh-CN" className="shrink-0 self-end text-xl leading-relaxed">
              {line.who === "问" ? "★" : `${line.who}：`}
            </span>
          )}
          <PrintedText text={line} blanks={blanks} className="min-w-0" />
        </div>
      ))}
    </div>
  );
}

/** A character with a part left out, or picked out in colour once the answer is known. */
export function Glyph({ glyph, solved = false }: { glyph: ExamGlyph; solved?: boolean }) {
  const [paths, setPaths] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    loadStrokes(glyph.char).then(
      (data) => active && setPaths(data.strokes),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [glyph.char]);
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={solved ? `Chữ ${glyph.char}` : "Chữ Hán thiếu một phần"}
      className="size-20 shrink-0 rounded-lg border bg-card"
    >
      <g transform="translate(6 81.4) scale(0.0859 -0.0859)">
        {paths.map((d, i) => {
          const missing = glyph.missing.includes(i);
          return missing && !solved ? null : (
            <path key={i} d={d} className={missing ? "fill-primary" : "fill-foreground"} />
          );
        })}
      </g>
    </svg>
  );
}
