import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { AccountSettings } from "./account-settings";
import { ThemeSettings } from "./theme-settings";

export const metadata: Metadata = { title: "Cài đặt" };

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Cá nhân" title="Cài đặt" description="Tùy chỉnh giao diện, lộ trình và mục tiêu học." />
      <Card>
        <ThemeSettings />
      </Card>
      <Card className="gap-5">
        <h2 className="text-xl font-semibold">Tài khoản và lộ trình</h2>
        <Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <AccountSettings />
        </Suspense>
      </Card>
    </div>
  );
}
