import { BadgeCheck, CircleDashed, Eye, OctagonX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ContentMeta, ReviewStatus } from "@/lib/content/schema";

const STATUS: Record<
  ReviewStatus,
  { label: string; variant: "butter" | "sky" | "sage" | "blush"; icon: typeof BadgeCheck }
> = {
  ai_draft: { label: "Bản nháp AI, chưa kiểm duyệt", variant: "butter", icon: CircleDashed },
  in_review: { label: "Đang kiểm duyệt", variant: "sky", icon: Eye },
  approved: { label: "Đã kiểm duyệt", variant: "sage", icon: BadgeCheck },
  rejected: { label: "Bị từ chối", variant: "blush", icon: OctagonX },
};

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const s = STATUS[status];
  const Icon = s.icon;
  return (
    <Badge variant={s.variant}>
      <Icon aria-hidden />
      {s.label}
    </Badge>
  );
}

/** Status, author and sources shown at the top or bottom of every piece of content. */
export function ContentProvenance({ meta }: { meta: ContentMeta }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <ReviewStatusBadge status={meta.reviewStatus} />
      <span>Biên soạn: {meta.author}</span>
      {meta.sources.length > 0 && (
        <span>
          Nguồn tham khảo:{" "}
          {meta.sources.map((s, i) => (
            <span key={s.title}>
              {i > 0 && "; "}
              {s.url ? (
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-ink underline underline-offset-2"
                >
                  {s.title}
                </a>
              ) : (
                s.title
              )}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
