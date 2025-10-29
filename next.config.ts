import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    // Image optimization configuration
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "**",
            },
            {
                protocol: "http",
                hostname: "localhost",
                port: "3000",
            },
             {
                protocol: "https",
                hostname: "samouly-store.vercel.app",
            },
        ],
        formats: ["image/webp", "image/avif"],
        minimumCacheTTL: 60,
    },

    // Security headers
    allowedDevOrigins: [
        "local-origin.dev",
        "*.local-origin.dev",
        "192.168.1.9",
        "localhost",
    ],

    async headers() {
        return [
            {
                source: "/(.*)",
                headers: [
                    {
                        key: "X-Frame-Options",
                        value: "DENY",
                    },
                    {
                        key: "X-Content-Type-Options",
                        value: "nosniff",
                    },
                    {
                        key: "X-XSS-Protection",
                        value: "1; mode=block",
                    },
                    {
                        key: "Referrer-Policy",
                        value: "strict-origin-when-cross-origin",
                    },
                    {
                        key: "Permissions-Policy",
                        value: "camera=(), microphone=(), geolocation=()",
                    },
                ],
            },
            {
                source: "/api/(.*)",
                headers: [
                    {
                        key: "Cache-Control",
                        value: "no-store, no-cache, must-revalidate",
                    },
                ],
            },
        ];
    },

    // Production optimizations
    compiler: {
        removeConsole: process.env.NODE_ENV === "production",
    },

    // Experimental features for performance
    experimental: {
        optimizeCss: true,
        optimizePackageImports: ["@prisma/client", "next-auth"],
    },

    // Output configuration for different deployment targets
    output:
        process.env.DEPLOYMENT_TARGET === "standalone"
            ? "standalone"
            : undefined,

    // Redirects for security
    async redirects() {
        return [
            {
                source: "/admin",
                destination: "/dashboard",
                permanent: true,
            },
        ];
    },

    // Rewrites for API versioning
    async rewrites() {
        return [
            {
                source: "/api/v1/:path*",
                destination: "/api/:path*",
            },
        ];
    },
};

export default nextConfig;
