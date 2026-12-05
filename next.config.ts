import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read learning content from content/*.json (also at request time for
  // paths not prerendered and for /api/search), so ship those files with the server.
  outputFileTracingIncludes: {
    "/**": ["./content/**/*.json"],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
