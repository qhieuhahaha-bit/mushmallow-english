import { Check, X } from "lucide-react";

import { RichText } from "./rich-text";

/** Strategy lessons describe a habit in Vietnamese; grammar lessons show English sentences. */
const langOf = (text: string) => (/[ăâđêôơưạ-ỹ]/i.test(text) ? "vi" : "en");

export function MistakeBox({ wrong, right, explanation }: { wrong: string; right: string; explanation: string }) {
  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="grid sm:grid-cols-2">
        <div className="flex items-start gap-2 bg-blush-soft px-4 py-3">
          <X className="mt-0.5 size-4 shrink-0 text-blush-ink" aria-hidden />
          <p lang={langOf(wrong)}>
            <span className="sr-only">Sai: </span>
            <span className="line-through decoration-blush-ink/60 decoration-2"><RichText text={wrong} /></span>
          </p>
        </div>
        <div className="flex items-start gap-2 bg-sage-soft px-4 py-3">
          <Check className="mt-0.5 size-4 shrink-0 text-sage-ink" aria-hidden />
          <p lang={langOf(right)} className="font-medium">
            <span className="sr-only">Đúng: </span>
            <RichText text={right} />
          </p>
        </div>
      </div>
      <p className="border-t bg-card px-4 py-2.5 text-sm leading-relaxed"><RichText text={explanation} /></p>
    </div>
  );
}
