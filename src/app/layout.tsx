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
    default: "Mushmallow English: học tiếng Anh và luyện thi IELTS",
    template: "%s · Mushmallow English",
  },
  description:
    "Nền tảng học tiếng Anh phổ thông lớp 6–12 và luyện thi IELTS từ mất gốc đến 8.5+: phát âm IPA, ngữ pháp, từ vựng, đề kiểm tra, trò chơi ôn tập.",
  applicationName: "Mushmallow English",
  appleWebApp: { capable: true, title: "Mushmallow", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eaf2fa" },
    { media: "(prefers-color-scheme: dark)", color: "#161d26" },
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
