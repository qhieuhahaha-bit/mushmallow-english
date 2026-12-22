import type { Metadata } from "next";

import { EmptyState, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Nhập môn" };

export default function Page() {
  return (
    <>
      <PageHeader title="Nhập môn" description="Pinyin, thanh điệu, quy tắc biến điệu, nét chữ và bộ thủ thông dụng." />
      <EmptyState title="Phần này đang được xây dựng">
        Bảng Pinyin, quy tắc phát âm và danh sách bộ thủ sẽ xuất hiện ở đây.
      </EmptyState>
    </>
  );
}
