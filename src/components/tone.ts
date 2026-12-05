import type { Tone } from "@/lib/navigation";

/** Class names for each pastel tone, written out in full so Tailwind can detect them. */
export const TONE_CLASSES: Record<Tone, { soft: string; fill: string; ink: string; border: string }> = {
  butter: { soft: "bg-butter-soft", fill: "bg-butter", ink: "text-butter-ink", border: "border-butter" },
  blush: { soft: "bg-blush-soft", fill: "bg-blush", ink: "text-blush-ink", border: "border-blush" },
  sky: { soft: "bg-sky-soft", fill: "bg-sky", ink: "text-sky-ink", border: "border-sky" },
  sage: { soft: "bg-sage-soft", fill: "bg-sage", ink: "text-sage-ink", border: "border-sage" },
  lavender: { soft: "bg-lavender-soft", fill: "bg-lavender", ink: "text-lavender-ink", border: "border-lavender" },
};
