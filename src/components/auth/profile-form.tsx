"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { Field, FormMessage, NativeSelect } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DAILY_GOALS, IDLE, TARGET_BANDS, type FormState } from "@/lib/auth/schemas";
import { IELTS_LEVELS } from "@/lib/navigation";

export interface ProfileDefaults {
  displayName: string | null;
  ieltsLevel: string | null;
  targetBand: number | null;
  dailyGoalMinutes: number;
}

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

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

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="ieltsLevel"
          label="Cấp độ bắt đầu"
          hint="Lộ trình 90 ngày bắt đầu từ band 5.0, ứng với Intermediate."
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
