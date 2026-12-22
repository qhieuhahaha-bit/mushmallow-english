"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useId, useState, useTransition } from "react";
import { CircleCheck, Layers, List, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CATEGORIES, CATEGORY_LABEL, type NotebookCategory } from "@/lib/learning/notebook-core";
import type { FlashcardItem, NotebookEntry } from "@/lib/learning/vocab";
import { addNotebookEntry, editNotebookEntry, removeFromNotebook, setEntryLearned } from "@/lib/learning/vocab-actions";
import { normalizeForSearch } from "@/lib/utils";

import { FlashcardDeck } from "./flashcard-deck";
import { SpeakButton } from "./speak-button";

const field = "w-full rounded-md border bg-card px-3 py-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
const select = "h-9 rounded-md border bg-card px-3 text-sm";
const OFFLINE = "Mất kết nối. Bạn thử lại nhé.";

const titleOf = (e: NotebookEntry) => e.item?.ref.headword ?? e.text ?? "";

const cardOf = (e: NotebookEntry): FlashcardItem =>
  e.item ?? {
    entryId: e.id,
    ref: { program: "ielts", type: "idiom", headword: e.text ?? "", pos: CATEGORY_LABEL[e.category] },
    ipa: e.details.ipa || null,
    meaningVi: e.details.meaningVi || e.note || "Bạn chưa ghi nghĩa hoặc cách sửa cho mục này.",
    definitionEn: e.details.better || null,
    example: e.details.example ? { en: e.details.example, vi: "" } : null,
  };

export function NotebookList({ entries: initial }: { entries: NotebookEntry[] }) {
  // Edits are applied to a copy, so the list answers at once; a refresh of the page data replaces it.
  const [source, setSource] = useState(initial);
  const [entries, setEntries] = useState(initial);
  if (source !== initial) {
    setSource(initial);
    setEntries(initial);
  }
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<NotebookCategory | "">("");
  const [status, setStatus] = useState<"learning" | "learned" | "">("");
  const [mode, setMode] = useState<"list" | "cards">("list");
  const [adding, setAdding] = useState(false);

  const q = normalizeForSearch(useDeferredValue(query).trim());
  const shown = entries.filter(
    (e) =>
      (!category || e.category === category) &&
      (!status || e.learned === (status === "learned")) &&
      (!q ||
        normalizeForSearch([titleOf(e), e.item?.meaningVi, e.note, e.details.meaningVi, e.details.better, e.tags.join(" ")].join(" ")).includes(q)),
  );
  const change = (id: string, patch: Partial<NotebookEntry>) => setEntries((all) => all.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  return (
    <div className="space-y-5">
      {adding ? (
        <EntryForm onClose={() => setAdding(false)} />
      ) : (
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden /> Thêm mục của tôi
        </Button>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trong sổ (tiếng Anh hoặc tiếng Việt)…"
            aria-label="Tìm trong sổ"
            className="bg-card pl-9"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value as NotebookCategory | "")} aria-label="Lọc theo loại" className={select}>
          <option value="">Mọi loại ({entries.length})</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]} ({entries.filter((e) => e.category === c).length})
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Lọc theo trạng thái" className={select}>
          <option value="">Đang học và đã thuộc</option>
          <option value="learning">Đang học</option>
          <option value="learned">Đã thuộc</option>
        </select>
        <div className="flex gap-1" role="group" aria-label="Cách xem">
          <Button size="sm" variant={mode === "list" ? "default" : "outline"} aria-pressed={mode === "list"} onClick={() => setMode("list")}>
            <List aria-hidden /> Danh sách
          </Button>
          <Button size="sm" variant={mode === "cards" ? "default" : "outline"} aria-pressed={mode === "cards"} onClick={() => setMode("cards")}>
            <Layers aria-hidden /> Flashcard
          </Button>
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-xl border bg-card p-6">
          Sổ tay đang trống. Bấm “Lưu vào sổ” trên thẻ từ, trên phần sửa bài nói, hoặc tự thêm mục ở trên.
        </p>
      ) : shown.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">Không có mục nào khớp bộ lọc.</p>
      ) : mode === "cards" ? (
        <FlashcardDeck key={shown.map((e) => e.id).join()} items={shown.map(cardOf)} emptyText="Không có mục nào khớp bộ lọc." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((e) => (
            <li key={e.id}>
              <EntryCard entry={e} onChange={(p) => change(e.id, p)} onRemoved={() => setEntries((all) => all.filter((x) => x.id !== e.id))} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const tagsOf = (s: string) =>
  [...new Set(s.split(",").map((t) => t.trim().slice(0, 30)).filter(Boolean))].slice(0, 10);

/** Adds an entry, or edits one. Library words keep their own text; only the note, category and tags change. */
function EntryForm({ entry, onSaved, onClose }: { entry?: NotebookEntry; onSaved?: (p: Partial<NotebookEntry>) => void; onClose: () => void }) {
  const id = useId();
  const router = useRouter();
  const [category, setCategory] = useState<NotebookCategory>(entry?.category ?? "vocabulary");
  const [text, setText] = useState(entry?.text ?? "");
  const [better, setBetter] = useState(entry?.details.better ?? "");
  const [example, setExample] = useState(entry?.details.example ?? "");
  const [note, setNote] = useState(entry?.note ?? "");
  const [tags, setTags] = useState(entry?.tags.join(", ") ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const own = !entry?.item;
  const correction = category === "mistake" || category === "speaking_correction";

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    start(async () => {
      const details = own ? { ...entry?.details, better: better.trim(), example: example.trim() } : entry!.details;
      const body = { note, category, tags: tagsOf(tags) };
      const res = await (entry
        ? editNotebookEntry({ id: entry.id, ...body, ...(own && { text, details }) })
        : addNotebookEntry({ text, details, ...body })
      ).catch(() => null);
      if (!res?.ok) return setError(res?.message ?? OFFLINE);
      // A new entry gets its id from the database, so the list is read again.
      if (!entry) router.refresh();
      onSaved?.({ ...body, note: note.trim() || null, details, ...(own && { text: text.trim() }) });
      onClose();
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-5" aria-label={entry ? "Sửa mục" : "Thêm mục mới"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 text-sm font-medium">
          <label htmlFor={`${id}-c`}>Loại</label>
          <select id={`${id}-c`} value={category} onChange={(e) => setCategory(e.target.value as NotebookCategory)} className={`${select} block w-full`}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </div>
        <label className="space-y-1 text-sm font-medium" htmlFor={`${id}-t`}>
          Nhãn, cách nhau bằng dấu phẩy
          <Input id={`${id}-t`} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="work, part 3" />
        </label>
      </div>
      {own && (
        <>
          <label className="block space-y-1 text-sm font-medium" htmlFor={`${id}-x`}>
            {correction ? "Câu hoặc cụm bị sai" : "Nội dung (từ, cụm, câu hoặc quy tắc)"}
            <textarea id={`${id}-x`} required maxLength={500} rows={2} value={text} onChange={(e) => setText(e.target.value)} className={field} />
          </label>
          <label className="block space-y-1 text-sm font-medium" htmlFor={`${id}-b`}>
            {correction ? "Cách nói đúng" : "Cách nói hay hơn (không bắt buộc)"}
            <Input id={`${id}-b`} lang="en" maxLength={1000} value={better} onChange={(e) => setBetter(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm font-medium" htmlFor={`${id}-e`}>
            Ví dụ (không bắt buộc)
            <Input id={`${id}-e`} lang="en" maxLength={800} value={example} onChange={(e) => setExample(e.target.value)} />
          </label>
        </>
      )}
      <label className="block space-y-1 text-sm font-medium" htmlFor={`${id}-n`}>
        Nghĩa hoặc ghi chú
        <textarea id={`${id}-n`} maxLength={2000} rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={field} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden />} {entry ? "Lưu thay đổi" : "Thêm vào sổ"}
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          Huỷ
        </Button>
      </div>
    </form>
  );
}

function EntryCard({ entry: e, onChange, onRemoved }: { entry: NotebookEntry; onChange: (p: Partial<NotebookEntry>) => void; onRemoved: () => void }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (editing) return <EntryForm entry={e} onSaved={onChange} onClose={() => setEditing(false)} />;

  const title = titleOf(e);
  const d = e.details;
  const ipa = e.item?.ipa ?? d.ipa;
  const example = e.item?.example?.en ?? d.example;
  const rule = e.category === "grammar";
  const act = (call: () => Promise<{ ok: true } | { ok: false; message: string }>, done: () => void) =>
    start(async () => {
      setError(null);
      const res = await call().catch(() => null);
      if (res?.ok) done();
      else setError(res?.message ?? OFFLINE);
    });

  return (
    <Card className="h-full gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="sky">{CATEGORY_LABEL[e.category]}</Badge>
        {e.learned && <Badge variant="sage">Đã thuộc</Badge>}
        {d.fromAi && <Badge variant="muted">Từ gợi ý của AI</Badge>}
        {e.tags.map((t) => (
          <Badge key={t} variant="outline">
            {t}
          </Badge>
        ))}
      </div>
      <div>
        <p className="flex items-start gap-1">
          <span lang={rule ? undefined : "en"} className="text-lg font-semibold">
            {title}
          </span>
          {!rule && <SpeakButton text={title} />}
        </p>
        {ipa && <p className="ipa text-sm text-muted-foreground">{ipa}</p>}
      </div>
      {(e.item?.meaningVi ?? d.meaningVi) && <p className="font-medium">{e.item?.meaningVi ?? d.meaningVi}</p>}
      {d.better && (
        <p>
          <span className="text-sm text-muted-foreground">Nên nói: </span>
          <span lang="en" className="font-medium">
            {d.better}
          </span>
        </p>
      )}
      {example && (
        <p lang="en" className="border-l-2 border-sage pl-3 text-muted-foreground">
          {example}
        </p>
      )}
      {e.note && <p className="whitespace-pre-wrap">{e.note}</p>}
      {d.usageVi && <p className="text-sm text-muted-foreground">Khi nào dùng: {d.usageVi}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => act(() => setEntryLearned(e.id, !e.learned), () => onChange({ learned: !e.learned }))}
        >
          <CircleCheck aria-hidden /> {e.learned ? "Học lại" : "Đã thuộc"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label={`Sửa “${title}”`}>
          <Pencil aria-hidden /> Sửa
        </Button>
        {confirming ? (
          <>
            <Button size="sm" variant="destructive" disabled={pending} onClick={() => act(() => removeFromNotebook(e.id), onRemoved)}>
              Xoá hẳn
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              Giữ lại
            </Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)} aria-label={`Xoá “${title}” khỏi sổ`}>
            <Trash2 aria-hidden /> Xoá
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </Card>
  );
}
