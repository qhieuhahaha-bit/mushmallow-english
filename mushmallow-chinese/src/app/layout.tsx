import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_SC } from "next/font/google";

import { AppShell } from "@/components/layout/app-shell";
import { OfflineSupport } from "@/components/pwa/offline-support";
import { PREPAINT_SCRIPT } from "@/lib/theme";

import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "vietnamese"], display: "swap" });

/** Split into many small files; the browser downloads only those holding the characters on screen. */
const notoSansSC = Noto_Sans_SC({ variable: "--font-noto-sc", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "Mushmallow Chinese: học tiếng Trung từ số 0 đến HSK 5", template: "%s · Mushmallow Chinese" },
  description:
    "Lộ trình học tiếng Trung cho người Việt: Pinyin, tập viết chữ Hán, từ vựng, ngữ pháp HSK 1–5 và thi thử HSK 1–4.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f8f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1715" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${inter.variable} ${notoSansSC.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <AppShell>{children}</AppShell>
        <OfflineSupport />
      </body>
    </html>
  );
}
