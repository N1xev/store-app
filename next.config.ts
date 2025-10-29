import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost", port: "3000" },
    ],
    formats: ["image/webp", "image/avif"],
    minimumCacheTTL: 60,
  },

  allowedDevOrigins: ["local-origin.dev", "*.local-origin.dev", "192.168.1.9", "localhost"],

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/api/(.*)",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
        ],
      },
    ];
  },

  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },

  experimental: {
    optimizeCss: true,
    optimizePackageImports: ["@prisma/client", "next-auth"],
  },

  // أهم تعديل هنا:
  output: "standalone", // نخلي البروجكت كامل standalone
  middleware: false, // يمنع أي middleware يتحول لـ Edge
  // لو حابب تحدد كمان كل الـ API routes تبقى server-only:
  serverRuntimeConfig: {
    prisma: true, // مجرد مؤشر، Prisma هتشتغل بس على server
  },

  async redirects() {
    return [
      { source: "/admin", destination: "/dashboard", permanent: true },
    ];
  },

  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: "/api/:path*" },
    ];
  },
};

export default nextConfig;