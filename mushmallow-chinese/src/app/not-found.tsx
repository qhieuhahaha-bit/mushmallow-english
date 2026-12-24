import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <PageHeader title="Không tìm thấy trang" description="Đường dẫn này không tồn tại hoặc đã được đổi." />
      <Button asChild>
        <Link href="/">Về trang tổng quan</Link>
      </Button>
    </>
  );
}
