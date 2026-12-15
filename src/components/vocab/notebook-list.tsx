"use client";

import { useMemo, useState, useTransition } from "react";
import { Layers, List, Loader2, Search, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { NotebookEntry } from "@/lib/learning/vocab";
import { removeFromNotebook, updateNotebookNote } from "@/lib/learning/vocab-actions";
import { normalizeForSearch } from "@/lib/utils";

import { FlashcardDeck } from "./flashcard-deck";
import { SpeakButton } from "./speak-button";

const TYPE_LABEL: Record<string, string> = {
  word: "Từ",
  collocation: "Collocation",
  phrasal_verb: "Phrasal verb",
  idiom: "Thành ngữ",
};

export function NotebookList({ entries: initial }: { entries: NotebookEntry[] }) {
  const [entries, setEntries] = useState(initial);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<string>("all");
  const [mode, setMode] = useState<"list" | "cards">("list");

  const shown = useMemo(() => {
    const q = normalizeForSearch(query.trim());
    return entries.filter(
      (e) =>
        e.item &&
        (type === "all" || e.item.ref.type === type) &&
        (!q || normalizeForSearch(`${e.item.ref.headword} ${e.item.meaningVi} ${e.note ?? ""}`).includes(q)),
    );
  }, [entries, query, type]);

  const types = [...new Set(entries.flatMap((e) => (e.item ? [e.item.ref.type] : [])))];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trong sổ (tiếng Anh hoặc tiếng Việt)…"
            aria-label="Tìm trong sổ"
            className="pl-9"
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          aria-label="Lọc theo loại"
          className="h-9 rounded-md border bg-card px-3 text-sm"
        >
          <option value="all">Tất cả ({entries.length})</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t] ?? t}
            </option>
          ))}
        </select>
        <div className="flex gap-1" role="group" aria-label="Cách xem">
          <Button size="sm" variant={mode === "list" ? "default" : "outline"} onClick={() => setMode("list")}>
            <List aria-hidden /> Danh sách
          </Button>
          <Button size="sm" variant={mode === "cards" ? "default" : "outline"} onClick={() => setMode("cards")}>
            <Layers aria-hidden /> Flashcard
          </Button>
        </div>
      </div>

      {mode === "cards" ? (
        <FlashcardDeck
          key={shown.map((e) => e.id).join()}
          items={shown.flatMap((e) => (e.item ? [e.item] : []))}
          emptyText="Không có từ nào khớp bộ lọc."
        />
      ) : shown.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">Không có từ nào khớp bộ lọc.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((e) => (
            <li key={e.id}>
              <EntryCard entry={e} onRemoved={() => setEntries((all) => all.filter((x) => x.id !== e.id))} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EntryCard({ entry, onRemoved }: { entry: NotebookEntry; onRemoved: () => void }) {
  const item = entry.item!;
  const [note, setNote] = useState(entry.note ?? "");
  const [savedNote, setSavedNote] = useState(entry.note ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const saveNote = () =>
    startTransition(async () => {
      const res = await updateNotebookNote(entry.id, note);
      if (res.ok) setSavedNote(note);
      setStatus(res.ok ? "Đã lưu ghi chú." : res.message);
    });
  const remove = () =>
    startTransition(async () => {
      const res = await removeFromNotebook(entry.id);
      if (res.ok) onRemoved();
      else setStatus(res.message);
    });

  return (
    <Card className="h-full gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span lang="en" className="text-xl font-semibold">
              {item.ref.headword}
            </span>
            <Badge variant="muted">{TYPE_LABEL[item.ref.type] ?? item.ref.type}</Badge>
          </p>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            {item.ipa && <span className="ipa">{item.ipa}</span>}
            <SpeakButton text={item.ref.headword} />
          </p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={remove}
          disabled={pending}
          aria-label={`Xoá “${item.ref.headword}” khỏi sổ`}
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
        </Button>
      </div>
      <p className="font-medium">{item.meaningVi}</p>
      {item.example && (
        <p lang="en" className="text-sm text-muted-foreground italic">
          {item.example.en}
        </p>
      )}
      <div className="space-y-1.5">
        <label htmlFor={`note-${entry.id}`} className="text-xs font-medium text-muted-foreground">
          Ghi chú của bạn
        </label>
        <textarea
          id={`note-${entry.id}`}
          value={note}
          maxLength={2000}
          rows={2}
          onChange={(e) => {
            setNote(e.target.value);
            setStatus(null);
          }}
          className="w-full rounded-md border bg-card px-3 py-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <div className="flex items-center justify-between gap-2">
          <span role="status" className="text-xs text-muted-foreground">
            {status}
          </span>
          {note !== savedNote && (
            <Button size="sm" variant="outline" onClick={saveNote} disabled={pending}>
              Lưu ghi chú
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
