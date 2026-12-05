import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["127.0.0.1", "localhost", "192.168.1.43", "192.168.110.70", "100.116.146.6"],
  images: {
    // Admin pastes image URLs from anywhere — allow all hosts through the optimizer.
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    // Dev server runs on localhost/LAN IPs — let the optimizer fetch local sources.
    // Dev-only: enabling this in production would let the optimizer proxy LAN addresses (SSRF).
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
  experimental: {
    // Tree-shake barrel imports at compile time — big dev+build speedup.
    optimizePackageImports: ["lucide-react"],
    // Request bodies default to 10MB — videos need more room to upload.
    proxyClientMaxBodySize: "100mb",
    serverActions: {
      // The dev preview proxy forwards to localhost:3000 while the browser's
      // origin keeps its own 127.0.0.1:<port> — allow it so Server Actions work.
      allowedOrigins: ["127.0.0.*"],
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // HTTPS-only after deploy — browsers refuse any http:// fallback for 2 years.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
  serverExternalPackages: ["sharp", "onnxruntime-node", "@imgly/background-removal-node"],
  // Tailwind runs via postcss.config.mjs (Turbopack's built-in PostCSS pipeline).
  // The previous custom "*.css" → "@tailwindcss/turbopack" loader spawned a Node
  // worker per transform and panicked Turbopack in restricted build environments.
};

export default nextConfig;
