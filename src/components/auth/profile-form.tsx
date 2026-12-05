"use client";

import { useActionState, useState } from "react";
import { BookOpenText, GraduationCap, Loader2 } from "lucide-react";

import { Field, FormMessage, NativeSelect } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DAILY_GOALS, IDLE, TARGET_BANDS, type FormState } from "@/lib/auth/schemas";
import { GRADES, IELTS_LEVELS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export interface ProfileDefaults {
  displayName: string | null;
  track: "foundation" | "ielts" | null;
  grade: number | null;
  ieltsLevel: string | null;
  targetBand: number | null;
  dailyGoalMinutes: number;
}

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

const TRACKS = [
  {
    value: "foundation",
    title: "English Foundation",
    text: "Học theo chương trình lớp 6 đến 12.",
    icon: BookOpenText,
    tone: "peer-checked:border-sage-ink peer-checked:bg-sage-soft",
  },
  {
    value: "ielts",
    title: "IELTS Academy",
    text: "Luyện IELTS theo band mục tiêu.",
    icon: GraduationCap,
    tone: "peer-checked:border-sky-ink peer-checked:bg-sky-soft",
  },
] as const;

function ChoiceGroup({ legend, error, children }: { legend: string; error?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2" aria-invalid={error ? true : undefined}>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </fieldset>
  );
}

export function ProfileForm({
  action,
  defaults,
  submitLabel,
}: {
  action: Action;
  defaults: ProfileDefaults;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const v = state.values;
  const [track, setTrack] = useState<string>(v?.track ?? defaults.track ?? "");
  const goal = Number(v?.dailyGoalMinutes ?? defaults.dailyGoalMinutes);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <FormMessage state={state} />

      <Field id="displayName" label="Tên hiển thị" hint="Không bắt buộc." error={state.errors?.displayName}>
        <Input
          name="displayName"
          maxLength={60}
          autoComplete="nickname"
          defaultValue={v?.displayName ?? defaults.displayName ?? ""}
        />
      </Field>

      <ChoiceGroup legend="Bạn muốn học theo lộ trình nào?" error={state.errors?.track}>
        <div className="grid gap-3 sm:grid-cols-2">
          {TRACKS.map((t) => (
            <label key={t.value} className="block cursor-pointer">
              <input
                type="radio"
                name="track"
                value={t.value}
                checked={track === t.value}
                onChange={() => setTrack(t.value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex h-full items-start gap-3 rounded-xl border-2 border-border bg-card p-4 transition-colors",
                  "peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 hover:border-ring",
                  t.tone,
                )}
              >
                <t.icon className="mt-0.5 size-5 shrink-0" aria-hidden />
                <span>
                  <span className="block font-semibold">{t.title}</span>
                  <span className="block text-sm text-muted-foreground">{t.text}</span>
                </span>
              </span>
            </label>
          ))}
        </div>
      </ChoiceGroup>

      {track === "foundation" ? (
        <Field id="grade" label="Bạn đang học lớp mấy?" error={state.errors?.grade}>
          <NativeSelect name="grade" defaultValue={v?.grade ?? defaults.grade?.toString() ?? ""}>
            <option value="">Chọn lớp</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}

      {track === "ielts" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="ieltsLevel"
            label="Cấp độ bắt đầu"
            hint="Chưa chắc? Chọn Beginner, sau này có bài kiểm tra xếp lớp."
            error={state.errors?.ieltsLevel}
          >
            <NativeSelect name="ieltsLevel" defaultValue={v?.ieltsLevel ?? defaults.ieltsLevel ?? ""}>
              <option value="">Chọn cấp độ</option>
              {IELTS_LEVELS.map((l) => (
                <option key={l.slug} value={l.slug}>
                  {l.title} (band {l.bandRange})
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="targetBand" label="Band mục tiêu" error={state.errors?.targetBand}>
            <NativeSelect name="targetBand" defaultValue={v?.targetBand ?? defaults.targetBand?.toString() ?? ""}>
              <option value="">Chọn band</option>
              {TARGET_BANDS.map((b) => (
                <option key={b} value={b}>
                  {b.toFixed(1)}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      ) : null}

      <ChoiceGroup legend="Mỗi ngày bạn muốn học bao lâu?" error={state.errors?.dailyGoalMinutes}>
        <div className="flex flex-wrap gap-2">
          {DAILY_GOALS.map((m) => (
            <label key={m} className="cursor-pointer">
              <input
                type="radio"
                name="dailyGoalMinutes"
                value={m}
                defaultChecked={goal === m}
                className="peer sr-only"
              />
              <span className="inline-flex h-10 items-center rounded-full border-2 border-border bg-card px-4 text-sm font-medium transition-colors peer-checked:border-butter-ink peer-checked:bg-butter-soft peer-checked:text-butter-ink peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 hover:border-ring">
                {m} phút
              </span>
            </label>
          ))}
        </div>
      </ChoiceGroup>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {submitLabel}
      </Button>
    </form>
  );
}
