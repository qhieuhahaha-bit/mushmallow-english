"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import { getCurrentUser } from "./dal";
import { AUTH_NOT_CONFIGURED, authErrorMessage } from "./messages";
import { safeNextPath } from "./routes";
import {
  emailOnlySchema,
  fieldErrors,
  newPasswordSchema,
  profileSchema,
  signInSchema,
  signUpSchema,
  toProfileRow,
  type FormState,
} from "./schemas";

/** The site's own origin, for links inside confirmation emails. */
async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const text = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = signInSchema.safeParse({
    email: text(form, "email"),
    password: text(form, "password"),
    next: text(form, "next"),
  });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "error", message: AUTH_NOT_CONFIGURED, values };

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) return { status: "error", message: authErrorMessage(error), values };

  const user = await getCurrentUser();
  redirect(user && !user.onboarded ? "/onboarding" : safeNextPath(parsed.data.next));
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email"), displayName: text(form, "displayName") };
  const parsed = signUpSchema.safeParse({
    displayName: text(form, "displayName"),
    email: text(form, "email"),
    password: text(form, "password"),
    confirmPassword: text(form, "confirmPassword"),
  });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "error", message: AUTH_NOT_CONFIGURED, values };

  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
      data: parsed.data.displayName ? { display_name: parsed.data.displayName } : undefined,
    },
  });
  if (error) return { status: "error", message: authErrorMessage(error), values };

  // Email confirmation turned off in Supabase: already signed in.
  if (data.session) redirect("/onboarding");

  return {
    status: "success",
    message: `Đã gửi thư xác nhận tới ${parsed.data.email}. Mở thư và bấm vào liên kết để kích hoạt tài khoản (nhớ xem cả mục Spam).`,
  };
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = emailOnlySchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "error", message: AUTH_NOT_CONFIGURED, values };

  const origin = await siteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });
  // Rate limits are worth reporting; anything else gets the same answer so
  // the form does not reveal which emails have accounts.
  if (error?.code?.startsWith("over_")) return { status: "error", message: authErrorMessage(error), values };

  return {
    status: "success",
    message: "Nếu email này có tài khoản, bạn sẽ nhận được thư hướng dẫn đặt lại mật khẩu trong vài phút.",
  };
}

export async function updatePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({
    password: text(form, "password"),
    confirmPassword: text(form, "confirmPassword"),
  });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "error", message: AUTH_NOT_CONFIGURED };

  const user = await getCurrentUser();
  if (!user) {
    return { status: "error", message: "Liên kết đặt lại mật khẩu đã hết hạn. Hãy yêu cầu liên kết mới." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", message: authErrorMessage(error) };

  redirect("/dashboard");
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}

function profileValues(form: FormData) {
  return {
    displayName: text(form, "displayName"),
    track: text(form, "track"),
    grade: text(form, "grade"),
    ieltsLevel: text(form, "ieltsLevel"),
    targetBand: text(form, "targetBand"),
    dailyGoalMinutes: text(form, "dailyGoalMinutes"),
  };
}

async function writeProfile(form: FormData, markOnboarded: boolean): Promise<FormState> {
  const values = profileValues(form);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "error", message: AUTH_NOT_CONFIGURED, values };
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", values };

  const row = { ...toProfileRow(parsed.data), ...(markOnboarded ? { onboarded_at: new Date().toISOString() } : {}) };
  const { error } = await supabase.from("profiles").update(row).eq("id", user.id);
  if (error) return { status: "error", message: "Chưa lưu được. Vui lòng thử lại.", values };

  return { status: "success", message: "Đã lưu thay đổi.", values };
}

export async function completeOnboarding(_prev: FormState, form: FormData): Promise<FormState> {
  const result = await writeProfile(form, true);
  if (result.status !== "success") return result;
  redirect("/dashboard");
}

export async function updateProfile(_prev: FormState, form: FormData): Promise<FormState> {
  return writeProfile(form, false);
}
