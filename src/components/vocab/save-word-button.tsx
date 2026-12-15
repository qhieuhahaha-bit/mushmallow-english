"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { BookmarkCheck, BookmarkPlus, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { saveToNotebook, type WordRef } from "@/lib/learning/vocab-actions";

/** Adds a word to the learner's notebook. Saving twice is harmless. */
export function SaveWordButton({ word }: { word: WordRef }) {
  const pathname = usePathname();
  const [state, setState] = useState<"idle" | "saved" | { error: string; guest: boolean }>("idle");
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const res = await saveToNotebook(word);
      setState(res.ok ? "saved" : { error: res.message, guest: res.reason === "guest" });
    });

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button type="button" size="sm" variant="outline" onClick={save} disabled={pending || state === "saved"}>
        {pending ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : state === "saved" ? (
          <BookmarkCheck aria-hidden />
        ) : (
          <BookmarkPlus aria-hidden />
        )}
        {state === "saved" ? "Đã lưu vào sổ" : "Lưu vào sổ"}
      </Button>
      {typeof state === "object" && (
        <span role="status" className="max-w-56 text-right text-xs text-muted-foreground">
          {state.guest ? (
            <>
              <Link
                href={`/login?next=${encodeURIComponent(pathname)}`}
                className="font-medium underline underline-offset-4"
              >
                Đăng nhập
              </Link>{" "}
              để lưu từ vào sổ.
            </>
          ) : (
            state.error
          )}
        </span>
      )}
    </span>
  );
}
