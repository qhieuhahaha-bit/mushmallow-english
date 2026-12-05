import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard, AuthUnavailable } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Quên mật khẩu" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Quên mật khẩu"
      description="Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết để đặt mật khẩu mới."
      footer={
        <Link href="/login" className="font-medium text-sky-ink underline-offset-4 hover:underline">
          Quay lại đăng nhập
        </Link>
      }
    >
      {isAuthConfigured() ? <ForgotPasswordForm /> : <AuthUnavailable />}
    </AuthCard>
  );
}
