import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SampleChip } from "@/components/chinese/sample-chip";
import { VoiceNotice } from "@/components/chinese/speak-button";
import { StrokeAnimation } from "@/components/chinese/stroke-animation";
import { RadicalBrowser } from "@/components/foundation/radical-browser";
import { RuleList } from "@/components/foundation/rule-list";
import { SectionFooter } from "@/components/foundation/section-footer";
import { SoundTable } from "@/components/foundation/sound-table";
import { StrokeFigure } from "@/components/foundation/stroke-figure";
import { ToneChart } from "@/components/foundation/tone-chart";
import { PageHeader } from "@/components/layout/page-header";
import { FINALS, INITIALS } from "@/data/foundation/pinyin";
import { RADICAL_GROUPS } from "@/data/foundation/radicals";
import { SPELLING_RULES, TONE_RULES } from "@/data/foundation/rules";
import { FOUNDATION_SECTIONS } from "@/data/foundation/sections";
import { STROKE_ORDER_RULES, STROKES } from "@/data/foundation/strokes";
import { TONES } from "@/data/foundation/tones";
import type { FoundationSectionId } from "@/types/content";

export const dynamicParams = false;

export function generateStaticParams() {
  return FOUNDATION_SECTIONS.map(({ id }) => ({ section: id }));
}

const findSection = (id: string) => FOUNDATION_SECTIONS.find((section) => section.id === id);

export async function generateMetadata({ params }: PageProps<"/nhap-mon/[section]">): Promise<Metadata> {
  return { title: findSection((await params).section)?.title };
}

function Tones() {
  return (
    <ul className="grid gap-3">
      {TONES.map((tone) => (
        <li
          key={tone.tone}
          className="grid items-center gap-x-6 gap-y-3 rounded-xl border bg-card p-4 sm:grid-cols-[auto_1fr_13rem]"
        >
          <ToneChart tone={tone} />
          <div>
            <h2 className="text-lg font-semibold">{tone.name}</h2>
            <p className="max-w-prose text-muted-foreground">{tone.tip}</p>
          </div>
          <SampleChip sample={tone.sample} />
        </li>
      ))}
    </ul>
  );
}

function Rules() {
  return (
    <div className="grid gap-12">
      <section>
        <h2 className="mb-6 text-2xl font-bold">Biến điệu</h2>
        <RuleList rules={TONE_RULES} />
      </section>
      <section>
        <h2 className="mb-6 text-2xl font-bold">Cách viết Pinyin</h2>
        <RuleList rules={SPELLING_RULES} />
      </section>
    </div>
  );
}

function Strokes() {
  return (
    <div className="grid gap-12">
      <section>
        <h2 className="mb-4 text-2xl font-bold">8 nét cơ bản</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {STROKES.map((stroke) => (
            <li key={stroke.id} className="flex items-center gap-4 rounded-xl border bg-card p-4">
              <StrokeFigure stroke={stroke} />
              <div>
                <h3 className="font-semibold">
                  {stroke.name}{" "}
                  <span className="font-normal text-muted-foreground">
                    <span lang="zh-CN">{stroke.nameZh}</span> <span lang="zh-Latn-pinyin">{stroke.pinyin}</span>
                  </span>
                </h3>
                <p className="text-muted-foreground">{stroke.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-4 text-2xl font-bold">Quy tắc bút thuận</h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {STROKE_ORDER_RULES.map((rule) => (
            <li key={rule.title} className="flex items-start gap-4 rounded-xl border bg-card p-4">
              <StrokeAnimation character={rule.character} size={112} />
              <div>
                <h3 className="font-semibold">{rule.title}</h3>
                <p className="text-muted-foreground">{rule.explanation}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

const CONTENT: Record<FoundationSectionId, { description: string; body: React.ReactNode }> = {
  "thanh-dieu": {
    description: "Cùng một âm “ma”, đổi thanh là đổi nghĩa. Bấm vào từng chữ để nghe và so sánh.",
    body: <Tones />,
  },
  pinyin: {
    description:
      "Mỗi âm tiết gồm thanh mẫu, vận mẫu và thanh điệu. Bấm vào một âm để nghe chữ ví dụ và xem mẹo đọc. Mẹo dựa trên âm tiếng Việt nên chỉ gần đúng, hãy luôn nghe và bắt chước.",
    body: <SoundTable initials={INITIALS} finals={FINALS} />,
  },
  "quy-tac": {
    description: "Một số thanh đổi cách đọc khi đứng cạnh nhau. Bấm vào ví dụ để nghe.",
    body: <Rules />,
  },
  "net-chu": {
    description: "Mọi chữ Hán đều ghép từ vài nét cơ bản và viết theo một thứ tự cố định.",
    body: <Strokes />,
  },
  "bo-thu": {
    description: "Bộ thủ thường gợi ý nghĩa của chữ. Dạng màu đỏ là cách viết khi bộ nằm trong chữ khác.",
    body: <RadicalBrowser groups={RADICAL_GROUPS} />,
  },
};

export default async function SectionPage({ params }: PageProps<"/nhap-mon/[section]">) {
  const section = findSection((await params).section);
  if (!section) notFound();
  const { description, body } = CONTENT[section.id];
  return (
    <>
      <PageHeader title={section.title} description={description} />
      <div className="mb-6 empty:hidden">
        <VoiceNotice />
      </div>
      {body}
      <SectionFooter id={section.id} />
    </>
  );
}
