"use client";

import { useRef, useState } from "react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { Mushroom } from "@/components/dashboard/mushroom";
import { Progress } from "@/components/ui/progress";
import { useToday } from "@/lib/day";
import { MUSHROOM_STAGES, mushroomState } from "@/lib/mushroom";
import { cn } from "@/lib/utils";
import type { ProgressState } from "@/types/progress";

const WOBBLE = [0, -7, 5, -3, 0].map((angle) => ({ transform: `rotate(${angle}deg)` }));

function statusText({ days, daysLeft, awake, justGrew }: ReturnType<typeof mushroomState>) {
  if (days === 0) return "Học bài đầu tiên để bào tử nảy mầm.";
  if (justGrew) return "Hôm nay nấm vừa lớn thêm một cỡ!";
  if (daysLeft === null) return "Nấm đã lớn hết cỡ. Cảm ơn bạn đã chăm nó!";
  return `Học thêm ${daysLeft} ngày nữa là nấm lớn.${awake ? "" : " Nấm đang ngủ, học một chút để nó thức dậy."}`;
}

export function MushroomCard({ progress }: { progress: ProgressState | null }) {
  const today = useToday();
  const drawing = useRef<HTMLSpanElement>(null);
  const [taps, setTaps] = useState(0);
  const mushroom = progress && today ? mushroomState(progress, today) : null;
  const saying = mushroom?.sayings[(mushroom.days + taps) % mushroom.sayings.length];

  function poke() {
    setTaps(taps + 1);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      drawing.current?.animate(WOBBLE, { duration: 500, easing: "ease-out" });
    }
  }

  return (
    <section aria-labelledby="mushroom" className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="grid min-h-48 items-center gap-x-8 gap-y-4 sm:grid-cols-[14rem_1fr]">
        <button
          type="button"
          onClick={poke}
          disabled={!mushroom}
          aria-label="Chạm vào nấm để nghe câu khác"
          className="mx-auto w-full max-w-56 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <span ref={drawing} className="block origin-bottom">
            <Mushroom
              stage={mushroom?.stage ?? 0}
              awake={mushroom?.awake ?? false}
              className={cn("w-full", !mushroom && "invisible")}
            />
          </span>
        </button>
        <div className="grid min-w-0 gap-4">
          <div>
            <h2 id="mushroom" className="text-xl font-semibold">
              Cây nấm của bạn
            </h2>
            {mushroom && (
              <p className="text-muted-foreground tabular-nums">
                {MUSHROOM_STAGES[mushroom.stage]?.title}, {mushroom.days} ngày đã học
              </p>
            )}
          </div>
          <div aria-live="polite">{saying && <ChineseSentence sentence={saying} />}</div>
          {mushroom && (
            <div className="grid gap-2 text-sm">
              <Progress value={mushroom.percent} aria-label="Tiến độ đến lần lớn tiếp theo" />
              <p>{statusText(mushroom)}</p>
            </div>
          )}
        </div>
      </div>
      {mushroom && (
        <details className="mt-4 border-t pt-3">
          <summary className="cursor-pointer rounded font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
            Xem nấm lớn lên thế nào
          </summary>
          <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
            {MUSHROOM_STAGES.map(({ days, title }, stage) => {
              const reached = stage <= mushroom.stage;
              return (
                <li key={days} aria-current={stage === mushroom.stage ? "step" : undefined} className="text-center">
                  <Mushroom stage={stage} awake className={cn("w-full", !reached && "opacity-30 grayscale")} />
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-muted-foreground">
                    {stage === mushroom.stage ? "Đang ở đây" : reached ? "Đã qua" : `${days} ngày học`}
                  </p>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-sm text-muted-foreground">
            Nghỉ vài ngày cũng không sao: nấm chỉ ngủ, không bao giờ nhỏ lại.
          </p>
        </details>
      )}
    </section>
  );
}
