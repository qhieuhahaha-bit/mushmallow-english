import Link from "next/link";
import { Compass } from "lucide-react";

import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg items-center px-4">
      <EmptyState
        icon={Compass}
        title="Không tìm thấy trang"
        description="Đường dẫn này không tồn tại hoặc đã được đổi. Anh/chị quay về trang tổng quan để tiếp tục học nhé."
        action={
          <Button asChild>
            <Link href="/dashboard">Về trang tổng quan</Link>
          </Button>
        }
        className="w-full bg-card"
      />
    </div>
  );
}
