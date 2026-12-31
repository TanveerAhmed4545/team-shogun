import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (isDev ? "http://localhost:4000" : "");
const socketSources = socketUrl ? `${new URL(socketUrl).origin} ${new URL(socketUrl).origin.replace(/^http/, "ws")}` : "";

// What the browser may load. Pages are prerendered, so inline scripts cannot carry a nonce.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://*.ibb.co",
  "font-src 'self' data:",
  `connect-src 'self' blob: data: ${socketSources}${isDev ? " ws:" : ""}`.trim(),
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // Compress all responses with Brotli/gzip
  compress: true,
  // Remove X-Powered-By header
  poweredByHeader: false,
  images: {
    // Auto-convert to AVIF first (50% smaller than WebP), fall back to WebP
    formats: ["image/avif", "image/webp"],
    // quality={100} is overkill — 85 is visually identical, significantly smaller
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.ibb.co",
      },
    ],
  },
  experimental: {
    // Tree-shake these large packages — only import what's actually used
    optimizePackageImports: ["lucide-react", "framer-motion", "gsap"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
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
    ];
  },
};

export default nextConfig;

