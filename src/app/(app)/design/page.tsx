import type { Metadata } from "next";
import { BookCheck, Clock3, Flame, Library, Sparkles } from "lucide-react";

import { BlockRenderer } from "@/components/content/block-renderer";
import { Callout } from "@/components/content/callout";
import { ContentProvenance, ReviewStatusBadge } from "@/components/content/review-status-badge";
import { ProgressRing } from "@/components/dashboard/progress-ring";
import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WordCard } from "@/components/vocab/word-card";
import { loadDesignShowcase } from "@/lib/content/samples";

export const metadata: Metadata = { title: "Hệ thống thiết kế" };

const SWATCHES = [
  {
    name: "Butter (vàng)",
    token: "butter",
    use: "Điểm nhấn, XP, chuỗi ngày học, ghi nhớ",
    fill: "bg-butter",
    soft: "bg-butter-soft",
    ink: "text-butter-ink",
  },
  {
    name: "Blush (hồng)",
    token: "blush",
    use: "Lỗi sai, Writing, thương hiệu",
    fill: "bg-blush",
    soft: "bg-blush-soft",
    ink: "text-blush-ink",
  },
  {
    name: "Sky (xanh dương)",
    token: "sky",
    use: "Thông tin, Listening, liên kết",
    fill: "bg-sky",
    soft: "bg-sky-soft",
    ink: "text-sky-ink",
  },
  {
    name: "Sage (xanh lá)",
    token: "sage",
    use: "Đúng, hoàn thành, Reading",
    fill: "bg-sage",
    soft: "bg-sage-soft",
    ink: "text-sage-ink",
  },
  {
    name: "Lavender (tím nhạt)",
    token: "lavender",
    use: "Ngữ pháp, công thức (dùng ít)",
    fill: "bg-lavender",
    soft: "bg-lavender-soft",
    ink: "text-lavender-ink",
  },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="border-b pb-2 text-2xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function DesignPage() {
  const { lesson, word } = loadDesignShowcase();

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Phase 1"
        title="Hệ thống thiết kế"
        description="Pastel Vintage: nền xanh dương pastel, bốn gam pastel vàng, hồng, xanh dương, xanh lá, chữ nâu đậm dễ đọc. Mọi trang trong Mushmallow English dùng chung các thành phần dưới đây."
      />

      <Section id="colors" title="Màu sắc">
        <p className="max-w-3xl text-muted-foreground">
          Mỗi gam có 3 sắc độ: <strong>fill</strong> (tô khối), <strong>soft</strong> (nền nhạt cho hộp nội dung) và{" "}
          <strong>ink</strong> (chữ đậm cùng tông, đạt độ tương phản WCAG AA trên nền soft). Chế độ tối dùng bộ màu
          riêng.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SWATCHES.map((s) => (
            <li key={s.token} className="overflow-hidden rounded-xl border bg-card">
              <div className={`h-16 ${s.fill}`} />
              <div className={`${s.soft} space-y-1 p-3`}>
                <p className={`${s.ink} font-semibold`}>{s.name}</p>
                <p className="text-xs text-foreground/80">{s.use}</p>
                <code className="block text-[0.7rem] text-muted-foreground">
                  {s.token} · {s.token}-soft · {s.token}-ink
                </code>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="type" title="Chữ">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Tiêu đề: Lora</p>
            <p className="font-serif text-3xl font-semibold">Học tiếng Anh mỗi ngày</p>
          </Card>
          <Card>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Nội dung: Be Vietnam Pro
            </p>
            <p className="leading-relaxed">Phông chữ hiển thị đầy đủ dấu tiếng Việt: ă â đ ê ô ơ ư, ạ ả ã ấ ầ ẩ ẫ ậ.</p>
          </Card>
          <Card>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Phiên âm IPA: Noto Sans</p>
            <p className="ipa text-2xl">/ˈθɔːt/ /ʃ ʒ ŋ ð ə ʊ/</p>
          </Card>
        </div>
      </Section>

      <Section id="controls" title="Nút, nhãn, ô nhập">
        <div className="flex flex-wrap gap-2">
          <Button>Bắt đầu học</Button>
          <Button variant="outline">Xem lại</Button>
          <Button variant="secondary">Bỏ qua</Button>
          <Button variant="ghost">Huỷ</Button>
          <Button variant="butter">
            <Sparkles aria-hidden /> Butter
          </Button>
          <Button variant="blush">Blush</Button>
          <Button variant="sky">Sky</Button>
          <Button variant="sage">Sage</Button>
          <Button variant="destructive">Xoá</Button>
          <Button disabled>Đang khoá</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>Mặc định</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="butter">B1</Badge>
          <Badge variant="blush">Writing</Badge>
          <Badge variant="sky">Listening</Badge>
          <Badge variant="sage">Đã hoàn thành</Badge>
          <Badge variant="lavender">Grammar</Badge>
          <ReviewStatusBadge status="ai_draft" />
          <ReviewStatusBadge status="approved" />
        </div>
        <div className="grid max-w-xl gap-3">
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Ô nhập thường</span>
            <Input placeholder="Nhập câu trả lời…" />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Ô nhập báo lỗi</span>
            <Input aria-invalid defaultValue="She don't like coffee." />
            <span className="block text-sm text-destructive">Chủ ngữ số ít cần &quot;doesn&apos;t&quot;.</span>
          </label>
        </div>
        <Tabs defaultValue="vocab" className="max-w-xl">
          <TabsList>
            <TabsTrigger value="vocab">Vocabulary</TabsTrigger>
            <TabsTrigger value="collo">Collocations</TabsTrigger>
            <TabsTrigger value="phrasal">Phrasal Verbs</TabsTrigger>
          </TabsList>
          <TabsContent value="vocab" className="text-sm text-muted-foreground">
            Tab dùng để chuyển giữa các nhóm từ trong một chủ đề.
          </TabsContent>
          <TabsContent value="collo" className="text-sm text-muted-foreground">
            Nội dung tab Collocations.
          </TabsContent>
          <TabsContent value="phrasal" className="text-sm text-muted-foreground">
            Nội dung tab Phrasal Verbs.
          </TabsContent>
        </Tabs>
      </Section>

      <Section id="callouts" title="Hộp lưu ý">
        <div className="grid gap-3 md:grid-cols-2">
          <Callout tone="info">Thông tin bổ sung, ngữ cảnh.</Callout>
          <Callout tone="tip">Mẹo ghi nhớ nhanh.</Callout>
          <Callout tone="warning">Trường hợp dễ nhầm, cần chú ý.</Callout>
          <Callout tone="remember">Điểm quan trọng phải ghi nhớ.</Callout>
        </div>
      </Section>

      <Section id="lesson" title="Trang bài học (đoạn trích mẫu)">
        <Callout tone="info" title="Về nội dung mẫu">
          Đoạn trích dưới đây được đọc từ file <code>content/samples/design-showcase.json</code> và kiểm tra bằng cùng
          schema với nội dung thật, để minh hoạ cách bài học hiển thị. Nội dung là bản nháp AI, chờ anh/chị duyệt.
        </Callout>
        <Card className="gap-6 p-6 sm:p-8">
          <header className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Ngữ pháp · Lớp 6</p>
            <h3 className="font-serif text-3xl font-semibold">
              {lesson.titleVi} <span className="font-normal text-muted-foreground">({lesson.titleEn})</span>
            </h3>
            <ContentProvenance meta={lesson.meta} />
          </header>
          <BlockRenderer blocks={lesson.blocks} />
        </Card>
      </Section>

      <Section id="word" title="Thẻ từ vựng">
        <div className="max-w-3xl">
          <WordCard item={word} />
        </div>
      </Section>

      <Section id="progress" title="Thống kê và tiến độ">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            icon={Clock3}
            label="Ví dụ có số liệu"
            value={42}
            unit="phút"
            hint="Minh hoạ giao diện"
            tone="sky"
          />
          <StatTile
            icon={BookCheck}
            label="Ví dụ có số liệu"
            value={7}
            unit="bài"
            hint="Minh hoạ giao diện"
            tone="sage"
          />
          <StatTile icon={Library} label="Khi chưa có dữ liệu" value={null} tone="lavender" />
          <StatTile icon={Flame} label="Khi chưa có dữ liệu" value={null} tone="butter" />
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <ProgressRing value={68} label="Tiến độ ví dụ" tone="sage" />
          <ProgressRing value={35} label="Tiến độ ví dụ" tone="blush" />
          <div className="w-full max-w-sm space-y-2">
            <Progress value={60} aria-label="Thanh tiến độ ví dụ" />
            <Progress value={30} indicatorClassName="bg-sky" aria-label="Thanh tiến độ ví dụ" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Các con số trong mục này chỉ để minh hoạ giao diện, không phải dữ liệu học tập.
        </p>
      </Section>

      <Section id="states" title="Trạng thái trống, lỗi, đang tải">
        <div className="grid gap-4 lg:grid-cols-2">
          <EmptyState
            title="Chưa có từ nào trong sổ"
            description="Từ Phase 4, anh/chị thêm được từ vào sổ ngay trong bài học."
          />
          <ErrorState />
        </div>
        <Card>
          <PageSkeleton />
        </Card>
      </Section>
    </div>
  );
}
