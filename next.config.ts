import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // No Next.js badge on the screen while the app is recorded or demoed.
  devIndicators: false,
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
