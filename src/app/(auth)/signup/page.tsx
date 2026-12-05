import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard, AuthUnavailable } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/auth-forms";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Đăng ký" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Tạo tài khoản"
      description="Miễn phí. Tài khoản giúp lưu tiến độ học, từ đã lưu và kết quả bài kiểm tra."
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-medium text-sky-ink underline-offset-4 hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      {isAuthConfigured() ? <SignupForm /> : <AuthUnavailable />}
    </AuthCard>
  );
}
