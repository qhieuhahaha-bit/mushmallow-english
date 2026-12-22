"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { BookmarkCheck, BookmarkPlus, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { addNotebookEntry, type EntryInput } from "@/lib/learning/vocab-actions";

/** Saves a correction, expression or rule to the notebook, where it joins the review schedule. */
export function SaveEntryButton({ entry, label = "Lưu vào sổ tay" }: { entry: EntryInput; label?: string }) {
  const pathname = usePathname();
  const [state, setState] = useState<"idle" | "saved" | { message: string; guest: boolean }>("idle");
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const res = await addNotebookEntry(entry).catch(() => null);
      if (!res) setState({ message: "Mất kết nối. Bạn thử lại nhé.", guest: false });
      else setState(res.ok ? "saved" : { message: res.message, guest: res.reason === "guest" });
    });
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" variant="outline" onClick={save} disabled={pending || state === "saved"}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : state === "saved" ? <BookmarkCheck aria-hidden /> : <BookmarkPlus aria-hidden />}
        {state === "saved" ? "Đã lưu" : label}
      </Button>
      {typeof state === "object" && (
        <span role="status" className="text-sm text-muted-foreground">
          {state.guest ? (
            <>
              <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="font-medium underline underline-offset-4">
                Đăng nhập
              </Link>{" "}
              để lưu vào sổ tay.
            </>
          ) : (
            state.message
          )}
        </span>
      )}
    </span>
  );
}
