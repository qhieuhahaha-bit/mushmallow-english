import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Đang ngoại tuyến" };

export default function OfflinePage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Bạn đang ngoại tuyến</h1>
      <p className="text-muted-foreground">
        Trang này chưa được lưu để xem khi không có mạng. Những trang bạn đã mở trước đó (bài học, từ vựng, đề) vẫn xem
        lại được. Bài làm đang dở của đề kiểm tra được giữ trên máy và sẽ nộp được khi có mạng.
      </p>
      <Button asChild>
        <Link href="/">Thử lại</Link>
      </Button>
    </main>
  );
}
