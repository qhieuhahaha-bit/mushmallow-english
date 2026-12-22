import type { Metadata } from "next";

import { AccountPanel } from "@/components/account/account-panel";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Tài khoản" };

export default function Page() {
  return (
    <>
      <PageHeader title="Tài khoản" description="Đăng nhập để học tiếp trên máy khác. Không đăng nhập vẫn học được." />
      <AccountPanel />
      <section className="mt-8 max-w-prose">
        <h2 className="mb-2 text-xl font-semibold">Những gì được đồng bộ</h2>
        <ul className="grid list-disc gap-1.5 pl-5">
          <li>Bài đã học, thẻ từ và lịch ôn, ngày học, điểm thi thử.</li>
          <li>Tiến độ có sẵn trên máy này được gộp vào tài khoản khi bạn đăng nhập lần đầu.</li>
          <li>Bài thi đang làm dở, giao diện và tốc độ đọc chỉ lưu trên từng máy.</li>
        </ul>
      </section>
    </>
  );
}
