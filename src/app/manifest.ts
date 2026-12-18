import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mushmallow English",
    short_name: "Mushmallow",
    description: "Học tiếng Anh lớp 6–12 và luyện thi IELTS: IPA, ngữ pháp, từ vựng, đề kiểm tra, trò chơi.",
    lang: "vi",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#eaf2fa",
    theme_color: "#eaf2fa",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
