import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read learning content from content/*.json (also at request time for
  // paths not prerendered and for /api/search), so ship those files with the server.
  outputFileTracingIncludes: {
    "/**": ["./content/**/*.json"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Its service worker must also cover "/chinese" itself, which is outside the folder it is served from.
  async headers() {
    return [
      {
        source: "/chinese/sw.js",
        headers: [
          { key: "Service-Worker-Allowed", value: "/chinese" },
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
    ];
  },
  // Mushmallow Chinese is a static export in public/chinese, where every page is an .html file.
  async rewrites() {
    return [
      { source: "/chinese", destination: "/chinese/index.html" },
      { source: "/chinese/:path*", destination: "/chinese/:path*.html" },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
