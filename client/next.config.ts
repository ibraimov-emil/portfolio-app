import type { NextConfig } from "next";

// NOTE: next.config.mjs takes precedence over this file in Next.js. Keep both
// in sync when changing settings, or delete the .mjs file and update Dockerfile.
const pythonApiUrl = (
  process.env.PYTHON_API_URL ??
  process.env.NEXT_PUBLIC_PYTHON_API_URL ??
  "http://localhost:8000"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: false,
  async redirects() {
    return [
      {
        source: "/resume",
        destination: "/cv",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        // Same-origin proxy to Django so Telegram auth session cookies are
        // first-party and survive Safari/Chrome/Telegram WebView restrictions.
        source: "/python-api/:path*",
        destination: `${pythonApiUrl}/:path*`,
      },
    ];
  },
  images: {
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "1337",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "strapi-back-emilibramovich.waw0.amvera.tech",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "portfolio-app-one-rouge.vercel.app",
        pathname: "/uploads/**",
      },
    ],
  },
};

export default nextConfig;