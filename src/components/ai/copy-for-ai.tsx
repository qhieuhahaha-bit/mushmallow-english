"use client";

import { useState } from "react";
import { Check, ClipboardCopy } from "lucide-react";

import { useIsClient } from "@/components/exam/use-exam";
import { Button } from "@/components/ui/button";
import { rememberBand, rememberedBand } from "@/lib/learning/mock-score";

const BANDS = Array.from({ length: 19 }, (_, i) => i / 2);

/** The band an outside AI gave, typed in by the learner so a full mock can count it. */
function OwnBand({ slug }: { slug: string }) {
  const [band, setBand] = useState(() => rememberedBand(slug, "self")?.toString() ?? "");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={`band-${slug}`} className="text-sm font-medium">
        Band AI cho bạn
      </label>
      <select
        id={`band-${slug}`}
        value={band}
        onChange={(e) => {
          setBand(e.target.value);
          rememberBand(slug, e.target.value === "" ? null : Number(e.target.value), "self");
        }}
        className="h-9 rounded-md border bg-card px-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <option value="">Chưa có</option>
        {BANDS.map((b) => (
          <option key={b} value={b}>
            {b.toLocaleString("vi-VN", { minimumFractionDigits: 1 })}
          </option>
        ))}
      </select>
      {band !== "" && (
        <span role="status" className="text-sm text-sage-ink">
          Đã lưu trên máy này
        </span>
      )}
    </div>
  );
}

/**
 * Marking without the site's own AI: copies the question, the learner's answer
 * and marking instructions, to paste into any AI chat they already use.
 */
export function CopyForAi({ slug, brief, answer }: { slug: string; brief: string; answer: string }) {
  const client = useIsClient();
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const [copiedAnswer, setCopiedAnswer] = useState("");
  const empty = !answer.trim();
  const full = `${brief}\n${answer.trim()}`;
  const copied = state === "copied" && copiedAnswer === answer;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full);
      setCopiedAnswer(answer);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return (
    <section aria-label="Nhờ AI miễn phí chấm" className="space-y-3 rounded-xl border bg-card p-5">
      <h2 className="font-semibold">Nhờ AI miễn phí chấm</h2>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Bấm nút bên dưới để chép đề, bài làm và lời dặn chấm.</li>
        <li>Mở ChatGPT, Gemini, Claude hoặc AI bạn hay dùng, dán vào rồi gửi.</li>
        <li>Nhập band AI cho vào ô dưới đây để trang Full Mock tính band tổng.</li>
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={copy} disabled={empty}>
          {copied ? <Check aria-hidden /> : <ClipboardCopy aria-hidden />} {copied ? "Đã chép" : "Chép bài để nhờ AI chấm"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {copied ? "Đã chép xong, giờ mở AI của bạn và dán vào." : empty ? "Làm bài xong thì nút này mới bấm được." : ""}
        </p>
      </div>
      {state === "failed" && (
        <div className="space-y-1">
          <label htmlFor={`copy-${slug}`} className="text-sm text-blush-ink">
            Trình duyệt không cho chép tự động. Hãy chọn hết chữ trong ô này rồi tự chép.
          </label>
          <textarea
            id={`copy-${slug}`}
            readOnly
            value={full}
            rows={6}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border bg-muted/30 p-3 text-sm"
          />
        </div>
      )}
      {client && <OwnBand key={slug} slug={slug} />}
      <p className="text-xs text-muted-foreground">
        Mỗi AI chấm một khác, nên coi band là ước lượng. Đừng ghi thông tin riêng tư trong bài, và kiểm tra độ tuổi mà AI đó cho phép dùng.
      </p>
    </section>
  );
}
