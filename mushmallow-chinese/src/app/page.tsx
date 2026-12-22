import { Dashboard } from "@/components/dashboard/dashboard";
import { PageHeader } from "@/components/layout/page-header";
import { UNIT_OUTLINE } from "@/data/outline";

export default function HomePage() {
  return (
    <>
      <PageHeader
        title="Học tiếng Trung từ số 0 đến HSK 4"
        description="Đi lần lượt từng chặng. Tiến độ được lưu ngay trên trình duyệt này."
      />
      <Dashboard units={UNIT_OUTLINE} />
    </>
  );
}
