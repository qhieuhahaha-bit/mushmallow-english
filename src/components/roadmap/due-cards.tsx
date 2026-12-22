"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FlashcardDeck } from "@/components/vocab/flashcard-deck";
import { loadDueCards } from "@/lib/learning/roadmap-actions";
import type { DueCards as Due } from "@/lib/learning/vocab";

/** Today's spaced-repetition cards, fetched when the step is opened. */
export function DueCards({ keyboard, onFinish }: { keyboard: boolean; onFinish: () => void }) {
  const [state, setState] = useState<Due | null | "loading" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    loadDueCards()
      .then((d) => live && setState(d))
      .catch(() => live && setState("error"));
    return () => {
      live = false;
    };
  }, [attempt]);

  if (state === "loading") return <Skeleton className="h-40 w-full" />;
  if (state === "error") {
    return (
      <div className="space-y-3">
        <p>Không tải được thẻ ôn. Bạn kiểm tra mạng rồi thử lại nhé.</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setState("loading");
            setAttempt((n) => n + 1);
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  }
  if (!state) return <p>Đăng nhập để có lịch ôn riêng. Khi học thử, bạn có thể bỏ qua bước này.</p>;
  if (state.cards.length === 0) {
    return (
      <p>
        {state.totalCards === 0
          ? "Chưa có từ nào đến lịch ôn. Các từ bạn học hôm nay sẽ quay lại ở đây vào những ngày sau."
          : "Hôm nay không có từ nào đến hạn. Bạn sang bước tiếp theo nhé."}
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {state.dueCount} thẻ đến hạn
        {state.dueCount > state.cards.length && `, hôm nay ôn ${state.cards.length} thẻ đầu tiên`}.
      </p>
      <FlashcardDeck items={state.cards} keyboard={keyboard} onFinish={onFinish} />
    </div>
  );
}
