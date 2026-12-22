/**
 * Site structure: routes, grades, IELTS levels and the sections inside each.
 * This is navigation config, not learning content. Lessons, vocabulary and
 * questions live in `content/` and the database.
 */
import {
  BookOpenText,
  ChartLine,
  ClipboardCheck,
  Gamepad2,
  GraduationCap,
  Headphones,
  LayoutDashboard,
  Layers,
  Library,
  ListChecks,
  Mic,
  NotebookPen,
  PenLine,
  Repeat2,
  Route,
  Settings,
  Shapes,
  Sparkles,
  SpellCheck2,
  TriangleAlert,
  Volume2,
  Waypoints,
  type LucideIcon,
} from "lucide-react";

export type Tone = "butter" | "blush" | "sky" | "sage" | "lavender";

export interface NavItem {
  title: string;
  /** Extra words for search (English and Vietnamese). */
  keywords?: string[];
  href: string;
  icon: LucideIcon;
  tone: Tone;
  /** The plan phase in which this page gets its real functionality. */
  phase: number;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Tổng quan",
    items: [
      {
        title: "Bảng điều khiển",
        keywords: ["dashboard", "trang chủ", "home"],
        href: "/dashboard",
        icon: LayoutDashboard,
        tone: "butter",
        phase: 3,
      },
    ],
  },
  {
    title: "Học tập",
    items: [
      {
        title: "Lộ trình 90 ngày",
        keywords: ["roadmap", "90 day", "lộ trình", "speaking", "band 7", "hôm nay học gì"],
        href: "/roadmap",
        icon: Route,
        tone: "butter",
        phase: 10,
      },
      {
        title: "English Foundation",
        keywords: ["tiếng anh phổ thông", "lớp 6", "lớp 12", "grade"],
        href: "/foundation",
        icon: BookOpenText,
        tone: "sage",
        phase: 3,
      },
      {
        title: "IELTS Academy",
        keywords: ["ielts", "luyện thi"],
        href: "/ielts",
        icon: GraduationCap,
        tone: "sky",
        phase: 4,
      },
      {
        title: "Thư viện collocation",
        keywords: ["collocation", "cụm từ", "verb noun"],
        href: "/collocations",
        icon: Waypoints,
        tone: "lavender",
        phase: 12,
      },
    ],
  },
  {
    title: "Luyện tập",
    items: [
      {
        title: "Speaking Studio",
        keywords: ["speaking", "luyện nói", "ghi âm", "mock test", "giám khảo", "record"],
        href: "/speaking",
        icon: Mic,
        tone: "butter",
        phase: 11,
      },
      {
        title: "Test Center",
        keywords: ["đề kiểm tra", "đề thi", "mock test", "giữa kì", "cuối kì"],
        href: "/tests",
        icon: ClipboardCheck,
        tone: "blush",
        phase: 5,
      },
      {
        title: "Trò chơi ôn tập",
        keywords: ["games", "game", "flashcards"],
        href: "/games",
        icon: Gamepad2,
        tone: "lavender",
        phase: 6,
      },
      {
        title: "Trung tâm ôn tập",
        keywords: ["review", "ôn tập hôm nay", "đến hạn", "flashcard", "spaced repetition", "srs"],
        href: "/review",
        icon: Repeat2,
        tone: "butter",
        phase: 4,
      },
    ],
  },
  {
    title: "Cá nhân",
    items: [
      {
        title: "Tiến độ học tập",
        keywords: ["progress", "thống kê", "biểu đồ", "heatmap"],
        href: "/progress",
        icon: ChartLine,
        tone: "sky",
        phase: 12,
      },
      {
        title: "Sổ tay của tôi",
        keywords: ["sổ từ vựng", "vocabulary notebook", "notebook"],
        href: "/notebook",
        icon: NotebookPen,
        tone: "sage",
        phase: 4,
      },
      {
        title: "Sổ lỗi sai",
        keywords: ["mistake notebook", "mistakes", "lỗi"],
        href: "/mistakes",
        icon: TriangleAlert,
        tone: "blush",
        phase: 8,
      },
      {
        title: "Cài đặt",
        keywords: ["settings", "giao diện", "dark mode", "chế độ tối"],
        href: "/settings",
        icon: Settings,
        tone: "sky",
        phase: 2,
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

/** Bottom navigation on phones: the five most used destinations. */
export const MOBILE_NAV: Pick<NavItem, "title" | "href" | "icon">[] = [
  { title: "Tổng quan", href: "/dashboard", icon: LayoutDashboard },
  { title: "Lộ trình", href: "/roadmap", icon: Route },
  { title: "Phổ thông", href: "/foundation", icon: BookOpenText },
  { title: "IELTS", href: "/ielts", icon: GraduationCap },
  { title: "Ôn tập", href: "/review", icon: Repeat2 },
];

/* ---------------------------- English Foundation --------------------------- */

export const GRADES = [6, 7, 8, 9, 10, 11, 12] as const;
export type Grade = (typeof GRADES)[number];

export function isGrade(value: number): value is Grade {
  return (GRADES as readonly number[]).includes(value);
}

export function gradeStage(grade: Grade): "THCS" | "THPT" {
  return grade <= 9 ? "THCS" : "THPT";
}

export interface SectionDef {
  slug: string;
  title: string;
  titleEn: string;
  description: string;
  icon: LucideIcon;
  tone: Tone;
}

export const FOUNDATION_SECTIONS: SectionDef[] = [
  {
    slug: "ipa",
    title: "Phát âm IPA",
    titleEn: "IPA & Pronunciation",
    description: "Bảng âm IPA, cách đặt khẩu hình, từ ví dụ",
    icon: Volume2,
    tone: "sky",
  },
  {
    slug: "grammar",
    title: "Ngữ pháp",
    titleEn: "Grammar",
    description: "Công thức, cách dùng, lỗi sai thường gặp, bài tập",
    icon: Shapes,
    tone: "lavender",
  },
  {
    slug: "vocabulary",
    title: "Từ vựng",
    titleEn: "Vocabulary",
    description: "Từ theo chủ đề, phiên âm, ví dụ Anh–Việt",
    icon: Library,
    tone: "sage",
  },
  {
    slug: "collocations",
    title: "Collocation",
    titleEn: "Collocations",
    description: "Những cụm từ hay đi cùng nhau",
    icon: Waypoints,
    tone: "butter",
  },
  {
    slug: "phrasal-verbs",
    title: "Cụm động từ",
    titleEn: "Phrasal Verbs",
    description: "Động từ + giới từ/trạng từ và nghĩa của chúng",
    icon: Layers,
    tone: "blush",
  },
  {
    slug: "word-families",
    title: "Họ từ",
    titleEn: "Word Families",
    description: "Danh từ, động từ, tính từ, trạng từ cùng gốc",
    icon: Sparkles,
    tone: "sky",
  },
  {
    slug: "stress-rules",
    title: "Trọng âm & quy tắc phát âm",
    titleEn: "Word Stress & Pronunciation Rules",
    description: "Quy tắc trọng âm, đuôi -s/-es, -ed, âm câm",
    icon: SpellCheck2,
    tone: "lavender",
  },
  {
    slug: "exercises",
    title: "Bài tập",
    titleEn: "Exercises",
    description: "Bài tập theo từng chủ điểm, có đáp án và giải thích",
    icon: ListChecks,
    tone: "sage",
  },
  {
    slug: "tests",
    title: "Đề kiểm tra",
    titleEn: "Tests",
    description: "Giữa kì, cuối kì và đề tổng quát",
    icon: ClipboardCheck,
    tone: "blush",
  },
  {
    slug: "games",
    title: "Trò chơi ôn tập",
    titleEn: "Review Games",
    description: "Ôn từ vựng và ngữ pháp bằng trò chơi",
    icon: Gamepad2,
    tone: "butter",
  },
];

/* ------------------------------ IELTS Academy ------------------------------ */

export interface IeltsLevel {
  slug: "beginner" | "intermediate" | "upper-intermediate" | "advanced";
  title: string;
  bandRange: string;
  goal: string;
  tone: Tone;
  hasIpa: boolean;
}

export const IELTS_LEVELS: IeltsLevel[] = [
  {
    slug: "beginner",
    title: "Beginner",
    bandRange: "0 – 4.5",
    goal: "Phát âm IPA, ngữ pháp nền, khoảng 1.500 từ thông dụng, làm quen định dạng đề",
    tone: "sage",
    hasIpa: true,
  },
  {
    slug: "intermediate",
    title: "Intermediate",
    bandRange: "4.5 – 6.0",
    goal: "Câu phức, paraphrase cơ bản, các dạng câu hỏi chính, viết đủ bố cục",
    tone: "sky",
    hasIpa: true,
  },
  {
    slug: "upper-intermediate",
    title: "Upper-Intermediate",
    bandRange: "6.0 – 7.5",
    goal: "Collocation học thuật, lập luận chặt chẽ, đa dạng cấu trúc, xử lý bẫy",
    tone: "butter",
    hasIpa: true,
  },
  {
    slug: "advanced",
    title: "Advanced",
    bandRange: "7.5 – 8.5+",
    goal: "Độ chính xác cao, từ vựng ít gặp dùng tự nhiên, phân tích tinh tế",
    tone: "blush",
    hasIpa: true,
  },
];

export function findIeltsLevel(slug: string): IeltsLevel | undefined {
  return IELTS_LEVELS.find((l) => l.slug === slug);
}

export const IELTS_SKILLS: (SectionDef & { ipaOnly?: boolean })[] = [
  {
    slug: "ipa",
    title: "Phát âm IPA",
    titleEn: "IPA",
    description: "Khẩu hình, cặp từ tối thiểu, trọng âm, từ ví dụ có giọng đọc",
    icon: Volume2,
    tone: "sky",
    ipaOnly: true,
  },
  {
    slug: "vocabulary",
    title: "Từ vựng",
    titleEn: "Vocabulary",
    description: "Từ vựng theo chủ đề, collocation, flashcard ôn tập",
    icon: Library,
    tone: "sage",
  },
  {
    slug: "grammar",
    title: "Ngữ pháp",
    titleEn: "Grammar",
    description: "Lý thuyết, sơ đồ, ví dụ phân tích, bài kiểm tra cuối bài",
    icon: Shapes,
    tone: "lavender",
  },
  {
    slug: "listening",
    title: "Listening",
    titleEn: "Listening",
    description: "Full test và luyện từng Part 1–4, transcript, phân tích bẫy",
    icon: Headphones,
    tone: "sky",
  },
  {
    slug: "reading",
    title: "Reading",
    titleEn: "Reading",
    description: "Full test và luyện từng Passage 1–3, bằng chứng trong bài",
    icon: BookOpenText,
    tone: "sage",
  },
  {
    slug: "writing",
    title: "Writing",
    titleEn: "Writing",
    description: "Task 1, Task 2: hướng dẫn, bài mẫu và AI chữa bài",
    icon: PenLine,
    tone: "blush",
  },
  {
    slug: "speaking",
    title: "Speaking",
    titleEn: "Speaking",
    description: "Part 1–3: cấu trúc, câu trả lời mẫu ghi âm và AI nhận xét",
    icon: Mic,
    tone: "butter",
  },
];

export function skillsForLevel(level: IeltsLevel) {
  return IELTS_SKILLS.filter((s) => !s.ipaOnly || level.hasIpa);
}

/* -------------------------------- Phase map -------------------------------- */

export const PHASES: Record<number, string> = {
  1: "Project Setup & Design System",
  2: "Authentication & Database",
  3: "Dashboard & English Foundation",
  4: "IELTS Academy",
  5: "Test Center",
  6: "Learning Games",
  7: "AI Writing & Speaking Feedback",
  8: "Learning Analytics & Personalisation",
  9: "PWA, Responsive Optimization & Testing",
  10: "90-Day IELTS Programme",
  11: "AI Speaking Studio",
  12: "Collocations, Notebook & Progress Tracker",
};
