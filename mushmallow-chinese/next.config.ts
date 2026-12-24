import path from "node:path";

import type { NextConfig } from "next";

/** Set by scripts/build-chinese.sh of the parent site, which serves a static export under this path. */
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  ...(basePath && { basePath, output: "export" }),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  turbopack: {
    // The parent folder holds another app with its own lockfile; keep this app self-contained.
    root: path.resolve(__dirname),
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
