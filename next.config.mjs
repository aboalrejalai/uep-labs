// Plain JavaScript on purpose: Hostinger's build server cannot run Next's native compiler
// (old glibc), so a next.config.ts could not be loaded there.

/** @type {import("next").NextConfig} */
const nextConfig = {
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
}

export default nextConfig
