import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose", "bcryptjs"],
  // Tailwind v4 via Turbopack loader (from the scaffold).
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // Note: `cacheComponents` is intentionally not enabled. Data is cached with tagged
  // `unstable_cache` (persists across deploys) and invalidated by admin mutations.
  images: {
    formats: ["image/avif", "image/webp"],
    localPatterns: [{ pathname: "/api/uploads/**" }, { pathname: "/images/**" }],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
