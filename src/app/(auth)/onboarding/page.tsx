import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard, AuthUnavailable } from "@/components/auth/auth-card";
import { ProfileForm } from "@/components/auth/profile-form";
import { Skeleton } from "@/components/ui/skeleton";
import { completeOnboarding } from "@/lib/auth/actions";
import { requireUser, shortName } from "@/lib/auth/dal";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Bắt đầu" };

async function Onboarding() {
  const user = await requireUser("/onboarding");
  return (
    <>
      <p className="text-sm">
        Chào <strong>{shortName(user)}</strong>! Trả lời vài câu để Mushmallow gợi ý bài học phù hợp. Bạn có thể đổi lại
        trong Cài đặt bất cứ lúc nào.
      </p>
      <ProfileForm action={completeOnboarding} defaults={user} submitLabel="Bắt đầu học" />
    </>
  );
}

export default function OnboardingPage() {
  return (
    <AuthCard title="Thiết lập lộ trình" className="max-w-xl">
      {isAuthConfigured() ? (
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <Onboarding />
        </Suspense>
      ) : (
        <AuthUnavailable />
      )}
    </AuthCard>
  );
}
