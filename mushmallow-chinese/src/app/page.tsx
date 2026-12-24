import { Dashboard } from "@/components/dashboard/dashboard";
import { PageHeader } from "@/components/layout/page-header";
import { UNIT_OUTLINE } from "@/data/outline";
import { STORY_OUTLINE } from "@/data/stories";

export default function HomePage() {
  return (
    <>
      <PageHeader
        title="Học tiếng Trung từ số 0 đến HSK 4"
        description="Đi lần lượt từng chặng. Bắt đầu ngay, không cần tài khoản."
      />
      <Dashboard units={UNIT_OUTLINE} chapters={STORY_OUTLINE} />
    </>
  );
}
