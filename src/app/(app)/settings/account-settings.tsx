import Link from "next/link";

import { ProfileForm } from "@/components/auth/profile-form";
import { Button } from "@/components/ui/button";
import { updateProfile } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/dal";
import { isAuthConfigured } from "@/lib/supabase/config";

export async function AccountSettings() {
  if (!isAuthConfigured()) {
    return (
      <p className="text-sm text-muted-foreground">
        Tính năng tài khoản chưa được bật trên máy chủ này, nên chưa lưu được lộ trình và mục tiêu học.
      </p>
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Đăng nhập để chọn lộ trình, band mục tiêu và thời gian học mỗi ngày. Các thiết lập được lưu theo tài khoản.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/login?next=/settings">Đăng nhập</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/signup">Tạo tài khoản</Link>
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {user.email ? (
        <p className="text-sm text-muted-foreground">
          Đang đăng nhập bằng <strong className="text-foreground">{user.email}</strong>.{" "}
          <Link href="/reset-password" className="text-sky-ink underline-offset-4 hover:underline">
            Đổi mật khẩu
          </Link>
        </p>
      ) : null}
      <ProfileForm action={updateProfile} defaults={user} submitLabel="Lưu thay đổi" />
    </div>
  );
}
