// NOTE: Next.js loads next.config.mjs before next.config.ts, so this file is
// the active config. Keep next.config.ts in sync when changing settings.
/** @type {import('next').NextConfig} */
const nextConfig = {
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
