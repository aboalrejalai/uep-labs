import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // No Next.js badge on the screen while the app is recorded or demoed.
  devIndicators: false,
  // Lesson audio and pictures are written while the server runs; `next start` serves only the
  // public/ files that existed at build time, so the newer ones come from a route.
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      fallback: [
        { source: "/audio/:path*", destination: "/api/files/audio/:path*" },
        { source: "/lesson-media/:path*", destination: "/api/files/lesson-media/:path*" },
      ],
    }
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
