import type { Metadata } from "next";

import { AuthCard, AuthUnavailable } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Đặt mật khẩu mới" };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Đặt mật khẩu mới" description="Chọn mật khẩu mới cho tài khoản của bạn.">
      {isAuthConfigured() ? <ResetPasswordForm /> : <AuthUnavailable />}
    </AuthCard>
  );
}
