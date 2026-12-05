import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard, AuthUnavailable } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/auth/routes";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Đăng nhập" };

const LINK_ERRORS: Record<string, string> = {
  link_invalid: "Liên kết đã hết hạn hoặc đã được dùng. Hãy đăng nhập, hoặc yêu cầu liên kết mới.",
  not_configured: "Tính năng tài khoản chưa được bật trên máy chủ này.",
};

async function LoginBody({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeNextPath(params.next) : undefined;
  const error = typeof params.error === "string" ? LINK_ERRORS[params.error] : undefined;
  return (
    <>
      {error ? (
        <p role="alert" className="rounded-lg bg-blush-soft px-3 py-2 text-sm text-blush-ink">
          {error}
        </p>
      ) : null}
      <LoginForm next={next} />
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title="Đăng nhập"
      description="Đăng nhập để lưu tiến độ, sổ từ vựng và lịch ôn tập."
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link href="/signup" className="font-medium text-sky-ink underline-offset-4 hover:underline">
            Đăng ký miễn phí
          </Link>
        </>
      }
    >
      {isAuthConfigured() ? (
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <LoginBody searchParams={searchParams} />
        </Suspense>
      ) : (
        <AuthUnavailable />
      )}
    </AuthCard>
  );
}
