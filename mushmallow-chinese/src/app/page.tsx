import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { VoiceNotice } from "@/components/chinese/speak-button";
import { PageHeader } from "@/components/layout/page-header";
import { StageList } from "@/components/stage-list";
import { STAGES } from "@/data/levels";
import { WELCOME } from "@/data/welcome";

export default function HomePage() {
  return (
    <>
      <PageHeader
        title="Học tiếng Trung từ số 0 đến HSK 4"
        description="Đi lần lượt từng chặng. Nếu chưa biết Pinyin, hãy bắt đầu ở Nhập môn."
      />
      <section aria-label="Nghe thử" className="mb-10 grid gap-4 rounded-xl border bg-card p-5">
        <ChineseSentence sentence={WELCOME} />
        <VoiceNotice />
      </section>
      <h2 className="mb-4 text-xl font-semibold">Lộ trình</h2>
      <StageList stages={STAGES} />
    </>
  );
}
