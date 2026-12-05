"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { Field, FormMessage } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/lib/auth/actions";
import { IDLE } from "@/lib/auth/schemas";

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {children}
    </Button>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, IDLE);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage state={state} />
      <Field id="email" label="Email" error={state.errors?.email}>
        <Input name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      </Field>
      <Field id="password" label="Mật khẩu" error={state.errors?.password}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm text-sky-ink underline-offset-4 hover:underline">
          Quên mật khẩu?
        </Link>
      </div>
      <Submit pending={pending}>Đăng nhập</Submit>
    </form>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signUp, IDLE);
  if (state.status === "success") return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field
        id="displayName"
        label="Tên hiển thị"
        hint="Không bắt buộc. Có thể đổi sau."
        error={state.errors?.displayName}
      >
        <Input name="displayName" autoComplete="nickname" maxLength={60} defaultValue={state.values?.displayName} />
      </Field>
      <Field id="email" label="Email" error={state.errors?.email}>
        <Input name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      </Field>
      <Field id="password" label="Mật khẩu" hint="Ít nhất 8 ký tự." error={state.errors?.password}>
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field id="confirmPassword" label="Nhập lại mật khẩu" error={state.errors?.confirmPassword}>
        <Input name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      <Submit pending={pending}>Tạo tài khoản</Submit>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, IDLE);
  if (state.status === "success") return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field id="email" label="Email đã đăng ký" error={state.errors?.email}>
        <Input name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      </Field>
      <Submit pending={pending}>Gửi liên kết đặt lại</Submit>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, IDLE);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field id="password" label="Mật khẩu mới" hint="Ít nhất 8 ký tự." error={state.errors?.password}>
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field id="confirmPassword" label="Nhập lại mật khẩu mới" error={state.errors?.confirmPassword}>
        <Input name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      <Submit pending={pending}>Lưu mật khẩu mới</Submit>
    </form>
  );
}
