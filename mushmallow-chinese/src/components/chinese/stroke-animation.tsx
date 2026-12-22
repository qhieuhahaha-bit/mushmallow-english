"use client";

import { Play } from "lucide-react";

import { GridBox } from "@/components/chinese/grid-box";
import { useHanziWriter } from "@/components/chinese/use-hanzi-writer";
import { Button } from "@/components/ui/button";

/** A character drawn stroke by stroke on the practice grid. */
export function StrokeAnimation({ character, size = 128 }: { character: string; size?: number }) {
  const { box, writer, failed } = useHanziWriter(character, size);
  return (
    <div className="flex w-fit flex-col items-center gap-2">
      <GridBox box={box} character={character} size={size} failed={failed} />
      {!failed && (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Xem cách viết chữ ${character}`}
          onClick={() => void writer.current?.animateCharacter()}
        >
          <Play /> Xem viết
        </Button>
      )}
    </div>
  );
}
