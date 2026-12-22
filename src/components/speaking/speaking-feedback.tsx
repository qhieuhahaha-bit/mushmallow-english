"use client";

import { useState, useTransition } from "react";
import { Loader2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SaveEntryButton } from "@/components/vocab/save-entry-button";
import { SpeakButton } from "@/components/vocab/speak-button";
import {
  MODEL_BANDS,
  sentenceAt,
  type ModelAnswers,
  type PronunciationResult,
  type SpeakingIssue,
  type SpeakingKind,
  type SpeechMetrics,
  type StudioFeedback,
} from "@/lib/ai/speaking-schema";
import { getModelAnswers } from "@/lib/learning/speaking-actions";
import { ERROR_LABEL } from "@/lib/speaking/core";
import { cn } from "@/lib/utils";

import { clockText } from "./use-answer-capture";

const KIND: Record<SpeakingKind, { label: string; mark: string; chip: string }> = {
  grammar: { label: "Lỗi ngữ pháp", mark: "bg-blush-soft text-blush-ink decoration-blush-ink", chip: "bg-blush" },
  vocabulary: { label: "Lỗi từ vựng, collocation", mark: "bg-peach-soft text-peach-ink decoration-peach-ink", chip: "bg-peach" },
  unnatural: { label: "Diễn đạt chưa tự nhiên", mark: "bg-sky-soft text-sky-ink decoration-sky-ink", chip: "bg-sky" },
  improvement: { label: "Có thể nâng cấp", mark: "bg-lavender-soft text-lavender-ink decoration-lavender-ink", chip: "bg-lavender" },
};

const CRITERIA = [
  ["fluency", "Fluency and Coherence"],
  ["lexical", "Lexical Resource"],
  ["grammar", "Grammatical Range and Accuracy"],
] as const;

/** The learner's words with clickable highlights; the open one explains itself below. */
function Highlights({ text, issues }: { text: string; issues: SpeakingIssue[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const parts: React.ReactNode[] = [];
  let at = 0;
  issues.forEach((it, i) => {
    if (it.start < at) return;
    parts.push(text.slice(at, it.start));
    const toggle = () => setOpen((o) => (o === i ? null : i));
    parts.push(
      // A span, not a button element: a long highlight must wrap with the text.
      <span
        key={i}
        role="button"
        tabIndex={0}
        aria-expanded={open === i}
        aria-controls="issue-detail"
        aria-label={`${text.slice(it.start, it.end)} (${KIND[it.kind].label})`}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        className={cn(
          "cursor-pointer rounded px-0.5 underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
          KIND[it.kind].mark,
          open === i && "ring-2 ring-current",
        )}
      >
        {text.slice(it.start, it.end)}
      </span>,
    );
    at = it.end;
  });
  parts.push(text.slice(at));
  const used = [...new Set(issues.map((i) => i.kind))];
  return (
    <div className="space-y-4">
      {used.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Chú thích màu">
          {used.map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={cn("size-3 rounded-sm", KIND[k].chip)} aria-hidden /> {KIND[k].label} ({issues.filter((i) => i.kind === k).length})
            </li>
          ))}
        </ul>
      )}
      <p lang="en" className="text-lg leading-9 whitespace-pre-wrap">
        {parts}
      </p>
      <div id="issue-detail" aria-live="polite">
        {open !== null ? (
          <IssueDetail key={open} issue={issues[open]} text={text} onClose={() => setOpen(null)} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {issues.length ? "Bấm vào chỗ được tô màu để xem giải thích và cách sửa." : "AI không đánh dấu lỗi cụ thể nào trong bài này."}
          </p>
        )}
      </div>
    </div>
  );
}

function IssueDetail({ issue: it, text, onClose }: { issue: SpeakingIssue; text: string; onClose: () => void }) {
  const original = sentenceAt(text, it.start, it.end);
  const rows: [string, string, boolean][] = [
    ["Câu gốc", original, true],
    ["Chỗ cần sửa", it.quote, true],
    ["Giải thích", it.explanationVi, false],
    ["Câu đã sửa", it.corrected, true],
    ["Cách nói tự nhiên hơn", it.natural, true],
    ["Phiên bản nâng cao", it.advanced, true],
    ["Ví dụ khác", it.example, true],
  ];
  return (
    <div className="space-y-4 rounded-xl border bg-background/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">
          {KIND[it.kind].label}
          <span className="font-normal text-muted-foreground"> · {ERROR_LABEL[it.tag]}</span>
        </p>
        <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label="Đóng giải thích">
          <X aria-hidden />
        </Button>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
        {rows.map(([label, value, en]) => (
          <div key={label} className="contents">
            <dt className="text-sm text-muted-foreground sm:pt-0.5">{label}</dt>
            <dd lang={en ? "en" : undefined} className={cn("leading-relaxed", label === "Câu đã sửa" && "font-medium")}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <SaveEntryButton
        entry={{
          text: original.slice(0, 500),
          note: it.explanationVi,
          category: "speaking_correction",
          details: { better: it.natural, example: it.example, fromAi: true },
        }}
      />
    </div>
  );
}

function List({ title, items, ordered }: { title: string; items: string[]; ordered?: boolean }) {
  if (!items.length) return null;
  const Tag = ordered ? "ol" : "ul";
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <Tag className={cn("mt-1.5 space-y-1.5 pl-5", ordered ? "list-decimal" : "list-disc")}>
        {items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </Tag>
    </div>
  );
}

export function PronunciationView({ result }: { result: PronunciationResult }) {
  const scores: [string, number | null][] = [
    ["Độ chính xác âm", result.accuracy],
    ["Độ trôi chảy", result.fluency],
    ["Ngữ điệu, trọng âm", result.prosody],
  ];
  return (
    <div className="space-y-3">
      <p>
        Điểm phát âm từ âm thanh: <strong className="text-xl tabular-nums">{result.overall}/100</strong>
      </p>
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {scores.map(([label, v]) => (
          <li key={label}>
            {label}: <strong className="tabular-nums">{v === null ? "chưa đo" : `${v}/100`}</strong>
          </li>
        ))}
      </ul>
      {result.weakWords.length > 0 && (
        <div>
          <p className="text-sm font-medium">Từ máy nghe chưa rõ, bấm loa để nghe mẫu:</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {result.weakWords.map((w, i) => (
              <li key={`${w.word}-${i}`} className="flex items-center gap-1 rounded-full border bg-card pl-3 text-sm">
                <span lang="en" className="font-medium">
                  {w.word}
                </span>
                <span className="text-muted-foreground tabular-nums">{w.accuracy}</span>
                {w.sounds.length > 0 && <span className="text-muted-foreground">âm {w.sounds.join(", ")}</span>}
                <SpeakButton text={w.word} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Azure AI Speech đo trên {result.seconds} giây đầu bản ghi, so với giọng Anh – Mỹ chuẩn. Đây là chỉ số của máy, không quy đổi thành band IELTS.
      </p>
    </div>
  );
}

function Models({ id, initial }: { id: string | null; initial: ModelAnswers | null }) {
  const [answers, setAnswers] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!answers) {
    if (!id) return null;
    return (
      <div className="space-y-2">
        <p>AI viết lại câu trả lời của chính bạn ở bốn mức band, giữ nguyên ý và trải nghiệm của bạn.</p>
        <Button
          variant="outline"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const res = await getModelAnswers(id).catch(() => null);
              if (res?.ok) setAnswers(res.answers);
              else setError(res?.message ?? "Mất kết nối. Bạn thử lại nhé.");
            })
          }
        >
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          {pending ? "AI đang viết, khoảng nửa phút…" : "Tạo câu trả lời mẫu"}
        </Button>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  }
  return (
    <Tabs defaultValue="6.5">
      <TabsList aria-label="Mức band">
        {MODEL_BANDS.map((b) => (
          <TabsTrigger key={b} value={b}>
            Band {b}
          </TabsTrigger>
        ))}
      </TabsList>
      {MODEL_BANDS.map((b) => (
        <TabsContent key={b} value={b} className="space-y-3 pt-3">
          <div className="flex items-start gap-1">
            <p lang="en" className="max-w-prose flex-1 leading-8 whitespace-pre-wrap">
              {answers[b].answer}
            </p>
            <SpeakButton text={answers[b].answer} label="Nghe câu trả lời mẫu" />
          </div>
          <List title="Đã nâng cấp những gì" items={answers[b].changesVi} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3 rounded-xl border bg-card p-5">
    <h2 className="text-xl font-semibold">{title}</h2>
    {children}
  </section>
);

/** Everything the learner gets back about one answer or session. */
export function SpeakingFeedbackView({
  feedback: f,
  text,
  corrected,
  metrics,
  pronunciation: measured,
  pronunciationNote,
  modelAnswers = null,
  id = null,
}: {
  feedback: StudioFeedback;
  text: string;
  corrected: string | null;
  metrics: SpeechMetrics | null;
  pronunciation: PronunciationResult | null;
  /** Shown when there is no pronunciation result: still running, or why not. */
  pronunciationNote?: string;
  modelAnswers?: ModelAnswers | null;
  id?: string | null;
}) {
  return (
    <div className="space-y-6" data-testid="speaking-feedback">
      <Section title="Band ước lượng">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <p className="text-center">
            <span className="block text-5xl font-semibold tabular-nums">{f.overall.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">trung bình 3 tiêu chí</span>
          </p>
          <dl className="min-w-0 flex-1 basis-72 space-y-3">
            {CRITERIA.map(([k, label]) => (
              <div key={k}>
                <dt className="flex justify-between gap-3 font-medium">
                  {label} <span className="tabular-nums">{f.bands[k].toFixed(1)}</span>
                </dt>
                <dd className="text-sm text-muted-foreground">{f.commentsVi[k]}</dd>
              </div>
            ))}
            <div>
              <dt className="flex justify-between gap-3 font-medium">
                Pronunciation <span>{measured ? `${measured.overall}/100` : "Chưa đánh giá"}</span>
              </dt>
              {!measured && (
                <dd className="text-sm text-muted-foreground">
                  {pronunciationNote ?? "Chỉ chấm phát âm khi có phân tích âm thanh thật, không đoán từ văn bản."}
                </dd>
              )}
            </div>
          </dl>
        </div>
        {metrics && (
          <p className="text-sm">
            Đo từ bản ghi: {metrics.words} từ trong {clockText(metrics.seconds)}
            {metrics.wordsPerMinute !== null && `, ${metrics.wordsPerMinute} từ/phút`}
            {metrics.longPauses !== null && `, ${metrics.longPauses} lần ngừng từ 1 giây trở lên`}
            {metrics.longestPauseS !== null && metrics.longPauses! > 0 && ` (lâu nhất ${metrics.longestPauseS} giây)`}.
          </p>
        )}
        <p className="text-xs text-muted-foreground">Ước lượng của AI để tự luyện, không phải điểm IELTS chính thức. AI có thể sai.</p>
      </Section>

      <Section title="Bài nói của bạn">
        <Highlights text={text} issues={f.issues} />
      </Section>

      {corrected && (
        <Section title="Bản đã sửa lỗi">
          <p lang="en" className="leading-8 whitespace-pre-wrap">
            {corrected}
          </p>
          <p className="text-sm text-muted-foreground">Chỉ sửa lỗi, giữ nguyên ý và cách nói của bạn. Văn bản gốc ở trên không bị thay đổi.</p>
        </Section>
      )}

      <Section title="Nhận xét">
        <p>{f.summaryVi}</p>
        <div className="grid gap-5 md:grid-cols-2">
          <List title="Điểm mạnh" items={f.strengthsVi} />
          <List title="Điểm yếu" items={f.weaknessesVi} />
          <List title="Nên sửa trước" items={f.prioritiesVi} ordered />
          <List title="Mục tiêu cho lần nói tới" items={f.goalsVi} ordered />
        </div>
      </Section>

      {measured && (
        <Section title="Phát âm">
          <PronunciationView result={measured} />
        </Section>
      )}

      {f.vocabulary.length > 0 && (
        <Section title="Nâng cấp từ vựng">
          <ul className="divide-y">
            {f.vocabulary.map((v) => (
              <li key={v.suggestion} className="space-y-2 py-4 first:pt-0 last:pb-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span lang="en" className="text-muted-foreground">
                    {v.original}
                  </span>
                  <span aria-label="thay bằng">→</span>
                  <span lang="en" className="text-lg font-semibold">
                    {v.suggestion}
                  </span>
                  <SpeakButton text={v.suggestion} />
                  {v.ipa && <span className="ipa text-muted-foreground">{v.ipa}</span>}
                  <Badge variant="muted">{v.cefr}</Badge>
                  <Badge variant="sky" lang="en">
                    {v.topic}
                  </Badge>
                </p>
                <p className="font-medium">{v.meaningVi}</p>
                <p>{v.explanationVi}</p>
                <p lang="en" className="border-l-2 border-sage pl-3">
                  {v.example}
                </p>
                <p className="text-sm text-muted-foreground">Khi nào dùng: {v.usageVi}</p>
                <SaveEntryButton
                  label="Lưu vào từ vựng của tôi"
                  entry={{
                    text: v.suggestion,
                    note: v.explanationVi,
                    category: v.suggestion.includes(" ") ? "collocation" : "vocabulary",
                    details: {
                      ipa: v.ipa,
                      meaningVi: v.meaningVi,
                      example: v.example,
                      usageVi: v.usageVi,
                      topic: v.topic,
                      cefr: v.cefr,
                      fromAi: true,
                    },
                  }}
                />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(id || modelAnswers) && (
        <Section title="Câu trả lời mẫu từ ý của bạn">
          <Models id={id} initial={modelAnswers} />
        </Section>
      )}
    </div>
  );
}
