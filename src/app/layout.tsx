import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Lora, Noto_Sans } from "next/font/google";

import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { PREPAINT_SCRIPT } from "@/lib/theme";

import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "latin-ext", "vietnamese"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin", "latin-ext", "vietnamese"],
  display: "swap",
});

/** Used only for IPA symbols, which Be Vietnam Pro does not cover. */
const noto = Noto_Sans({
  variable: "--font-noto",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Mushmallow IELTS: lộ trình 90 ngày từ band 5.0 hướng tới 7.0+",
    template: "%s · Mushmallow IELTS",
  },
  description:
    "Lộ trình IELTS 90 ngày: ngữ pháp, từ vựng, collocation, luyện nói có ghi âm, ôn tập ngắt quãng và đề thi thử.",
  applicationName: "Mushmallow IELTS",
  appleWebApp: { capable: true, title: "Mushmallow IELTS", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6ec" },
    { media: "(prefers-color-scheme: dark)", color: "#1d1916" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${beVietnam.variable} ${lora.variable} ${noto.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
