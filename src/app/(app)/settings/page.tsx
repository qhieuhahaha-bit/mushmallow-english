import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";
import { Card } from "@/components/ui/card";

import { ThemeSettings } from "./theme-settings";

export const metadata: Metadata = { title: "Cài đặt" };

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Cá nhân" title="Cài đặt" description="Tùy chỉnh giao diện và tài khoản." />
      <Card>
        <ThemeSettings />
      </Card>
      <ComingSoon
        phase={2}
        features={[
          "Tài khoản, đăng nhập bằng email hoặc Google",
          "Mục tiêu học mỗi ngày",
          "Chọn lộ trình: lớp đang học hoặc band IELTS mục tiêu",
        ]}
      />
    </div>
  );
}
