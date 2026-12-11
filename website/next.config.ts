import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds a plain static copy (out/) for hosts without a Node server.
const exportBuild = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(exportBuild ? { output: "export" as const, distDir: ".next-export", images: { unoptimized: true } } : {}),
  // Server-rendering features; the static export has no server, so they are off there.
  cacheComponents: !exportBuild,
  partialPrefetching: !exportBuild,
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
