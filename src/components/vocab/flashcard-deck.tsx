"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Loader2, RotateCcw, Shuffle } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { RATING_LABEL, type SrsRating } from "@/lib/learning/srs";
import type { FlashcardItem } from "@/lib/learning/vocab";
import { reviewEntry, reviewWord } from "@/lib/learning/vocab-actions";
import { cn } from "@/lib/utils";

import { SpeakButton } from "./speak-button";

const RATING_STYLE: Record<SrsRating, string> = {
  1: "border-blush bg-blush-soft text-blush-ink hover:bg-blush-soft/70",
  2: "border-butter bg-butter-soft text-butter-ink hover:bg-butter-soft/70",
  3: "border-sky bg-sky-soft text-sky-ink hover:bg-sky-soft/70",
  4: "border-sage bg-sage-soft text-sage-ink hover:bg-sage-soft/70",
};

const RATING_HINT: Record<SrsRating, string> = {
  1: "chưa nhớ",
  2: "nhớ nhưng chật vật",
  3: "nhớ được",
  4: "quá dễ",
};

/**
 * Flip a card, then say how well you remembered it. For signed-in learners
 * each rating updates the word's FSRS schedule; guests can still practise.
 */
export function FlashcardDeck({
  items,
  emptyText,
  keyboard = true,
  onFinish,
}: {
  items: FlashcardItem[];
  emptyText?: string;
  /** Off while the deck is mounted but hidden, so shortcuts reach only the visible one. */
  keyboard?: boolean;
  /** Called when the last card has been rated. */
  onFinish?: () => void;
}) {
  const pathname = usePathname();
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<SrsRating[]>([]);
  const [message, setMessage] = useState<{ tone: "info" | "warning"; text: string } | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const done = index >= order.length;
  const card = done ? null : items[order[index]];

  const rate = useCallback(
    (rating: SrsRating) => {
      if (!card || !flipped || pending) return;
      startTransition(async () => {
        const res = card.entryId ? await reviewEntry(card.entryId, rating) : await reviewWord(card.ref, rating);
        if (res.ok) setSaved(`Lần ôn tiếp theo của “${card.ref.headword}”: ${res.next}.`);
        else {
          setSaved(null);
          // Tell guests once; keep going either way so practice never blocks.
          setMessage((m) => m ?? { tone: res.reason === "guest" ? "info" : "warning", text: res.message });
        }
        setRatings((r) => [...r, rating]);
        setFlipped(false);
        setIndex((i) => i + 1);
        if (index + 1 === order.length) onFinish?.();
      });
    },
    [card, flipped, pending, index, order.length, onFinish],
  );

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === " " || e.key === "Enter") {
        if (!card) return;
        // A focused button or link keeps its own Space and Enter.
        if (e.target instanceof HTMLElement && e.target.closest("button, a, [role=button]")) return;
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (["1", "2", "3", "4"].includes(e.key)) rate(Number(e.key) as SrsRating);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, rate, keyboard]);

  const restart = (shuffle: boolean) => {
    const next = items.map((_, i) => i);
    if (shuffle) {
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
    }
    setOrder(next);
    setIndex(0);
    setFlipped(false);
    setRatings([]);
    setSaved(null);
  };

  if (items.length === 0) {
    return <p className="rounded-xl border bg-card p-6 text-muted-foreground">{emptyText ?? "Chưa có thẻ nào."}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={(100 * Math.min(index, order.length)) / order.length} className="h-2" aria-label="Tiến độ" />
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {Math.min(index + 1, order.length)}/{order.length}
        </span>
      </div>

      {message && (
        <Callout tone={message.tone} title={message.tone === "info" ? "Bạn đang học thử" : "Chưa lưu được"}>
          {message.text}{" "}
          {message.tone === "info" && (
            <Link
              href={`/login?next=${encodeURIComponent(pathname)}`}
              className="font-medium underline underline-offset-4"
            >
              Đăng nhập
            </Link>
          )}
        </Callout>
      )}

      {card ? (
        <>
          <Card
            role="button"
            tabIndex={0}
            aria-label={flipped ? "Mặt sau của thẻ. Bấm để lật lại" : "Mặt trước của thẻ. Bấm để lật"}
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
              e.preventDefault();
              setFlipped((f) => !f);
            }}
            className="min-h-64 cursor-pointer items-center justify-center gap-4 px-6 py-10 text-center select-none"
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              <p lang="en" className="font-serif text-4xl font-semibold">
                {card.ref.headword}
              </p>
              <span onClick={(e) => e.stopPropagation()}>
                <SpeakButton text={card.ref.headword} />
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {card.ipa && <span className="ipa text-lg text-muted-foreground">{card.ipa}</span>}
              <Badge variant="muted">{card.ref.pos}</Badge>
            </div>
            {flipped ? (
              <div className="w-full max-w-xl space-y-3 border-t pt-4">
                <p className="text-xl font-medium">{card.meaningVi}</p>
                {card.definitionEn && (
                  <p lang="en" className="text-muted-foreground italic">
                    {card.definitionEn}
                  </p>
                )}
                {card.example && (
                  <div className="rounded-lg bg-muted/50 px-4 py-3 text-left">
                    <p lang="en" className="font-medium">
                      {card.example.en}
                    </p>
                    {card.example.vi && <p className="text-sm text-muted-foreground">{card.example.vi}</p>}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nhớ nghĩa của từ rồi bấm vào thẻ (hoặc <Kbd>Space</Kbd>) để lật.
              </p>
            )}
          </Card>

          {flipped ? (
            <div className="space-y-2">
              <p className="text-center text-sm text-muted-foreground">Bạn nhớ từ này đến mức nào?</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {([1, 2, 3, 4] as SrsRating[]).map((r) => (
                  <Button
                    key={r}
                    variant="outline"
                    disabled={pending}
                    onClick={() => rate(r)}
                    className={cn("h-auto flex-col gap-0 py-2", RATING_STYLE[r])}
                  >
                    <span className="font-semibold">
                      {r}. {RATING_LABEL[r]}
                    </span>
                    <span className="text-xs font-normal opacity-80">{RATING_HINT[r]}</span>
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <Button className="w-full" variant="outline" onClick={() => setFlipped(true)}>
              Lật thẻ
            </Button>
          )}
          {pending && (
            <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Đang lưu…
            </p>
          )}
          {saved && !pending && (
            <p className="text-center text-sm text-muted-foreground" aria-live="polite">
              {saved}
            </p>
          )}
        </>
      ) : (
        <Card className="gap-3 text-center">
          <p className="font-serif text-2xl font-semibold">Xong {order.length} thẻ!</p>
          <p className="text-muted-foreground">
            {([1, 2, 3, 4] as SrsRating[])
              .map((r) => `${RATING_LABEL[r]}: ${ratings.filter((x) => x === r).length}`)
              .join(" · ")}
          </p>
          {saved !== null || message === null ? (
            <p className="text-sm text-muted-foreground">
              Các từ đã được xếp lịch ôn. Xem lại ở mục{" "}
              <Link href="/review" className="font-medium underline underline-offset-4">
                Ôn tập hôm nay
              </Link>
              .
            </p>
          ) : null}
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => restart(false)}>
              <RotateCcw aria-hidden /> Học lại
            </Button>
            <Button variant="outline" onClick={() => restart(true)}>
              <Shuffle aria-hidden /> Trộn thẻ và học lại
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
