import { Check, X } from "lucide-react";

export function MistakeBox({ wrong, right, explanation }: { wrong: string; right: string; explanation: string }) {
  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="grid sm:grid-cols-2">
        <div className="flex items-start gap-2 bg-blush-soft px-4 py-3">
          <X className="mt-0.5 size-4 shrink-0 text-blush-ink" aria-hidden />
          <p lang="en">
            <span className="sr-only">Sai: </span>
            <span className="line-through decoration-blush-ink/60 decoration-2">{wrong}</span>
          </p>
        </div>
        <div className="flex items-start gap-2 bg-sage-soft px-4 py-3">
          <Check className="mt-0.5 size-4 shrink-0 text-sage-ink" aria-hidden />
          <p lang="en" className="font-medium">
            <span className="sr-only">Đúng: </span>
            {right}
          </p>
        </div>
      </div>
      <p className="border-t bg-card px-4 py-2.5 text-sm leading-relaxed">{explanation}</p>
    </div>
  );
}
