/**
 * Form validation shared by the browser (instant feedback) and Server
 * Actions (the real check). Messages are Vietnamese because they are shown
 * to learners.
 */
import { z } from "zod";

const blankToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "Email chưa đúng định dạng." }));
export const passwordField = z
  .string()
  .min(8, { message: "Mật khẩu cần ít nhất 8 ký tự." })
  .max(72, { message: "Mật khẩu tối đa 72 ký tự." });

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, { message: "Nhập mật khẩu." }),
  next: z.string().optional(),
});

export const signUpSchema = z
  .object({
    displayName: z.preprocess(blankToUndefined, z.string().trim().max(60).optional()),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Hai mật khẩu chưa khớp nhau.",
  });

export const emailOnlySchema = z.object({ email: emailField });

export const newPasswordSchema = z
  .object({ password: passwordField, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Hai mật khẩu chưa khớp nhau.",
  });

export const IELTS_LEVEL_CODES = ["beginner", "intermediate", "upper-intermediate", "advanced"] as const;
export const TARGET_BANDS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9] as const;
export const DAILY_GOALS = [10, 15, 20, 30, 45, 60] as const;

export const profileSchema = z
  .object({
    displayName: z.preprocess(
      blankToUndefined,
      z.string().trim().max(60, { message: "Tên hiển thị tối đa 60 ký tự." }).optional(),
    ),
    track: z.enum(["foundation", "ielts"], { message: "Chọn lộ trình học." }),
    grade: z.preprocess(blankToUndefined, z.coerce.number().int().min(6).max(12).optional()),
    ieltsLevel: z.preprocess(blankToUndefined, z.enum(IELTS_LEVEL_CODES).optional()),
    targetBand: z.preprocess(
      blankToUndefined,
      z.coerce
        .number()
        .refine((n) => (TARGET_BANDS as readonly number[]).includes(n), { message: "Band mục tiêu chưa hợp lệ." })
        .optional(),
    ),
    dailyGoalMinutes: z.coerce
      .number({ message: "Chọn thời gian học mỗi ngày." })
      .int()
      .min(5, { message: "Ít nhất 5 phút mỗi ngày." })
      .max(240, { message: "Tối đa 240 phút mỗi ngày." }),
  })
  .superRefine((v, ctx) => {
    if (v.track === "foundation" && v.grade === undefined) {
      ctx.addIssue({ code: "custom", path: ["grade"], message: "Chọn lớp đang học." });
    }
    if (v.track === "ielts") {
      if (!v.ieltsLevel) ctx.addIssue({ code: "custom", path: ["ieltsLevel"], message: "Chọn cấp độ IELTS." });
      if (v.targetBand === undefined)
        ctx.addIssue({ code: "custom", path: ["targetBand"], message: "Chọn band mục tiêu." });
    }
  });
export type ProfileInput = z.infer<typeof profileSchema>;

/** Turns a parsed profile into the columns of public.profiles. */
export function toProfileRow(v: ProfileInput) {
  return {
    display_name: v.displayName ?? null,
    track: v.track,
    grade: v.track === "foundation" ? (v.grade ?? null) : null,
    ielts_level: v.track === "ielts" ? (v.ieltsLevel ?? null) : null,
    target_band: v.track === "ielts" ? (v.targetBand ?? null) : null,
    daily_goal_minutes: v.dailyGoalMinutes,
  };
}

/** Field errors keyed by field name, first message only. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export interface FormState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string>;
  /** Echo of what was typed (never passwords) so the form keeps it after an error. */
  values?: Record<string, string>;
}

export const IDLE: FormState = { status: "idle" };
