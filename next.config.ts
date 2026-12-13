import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
const apiTarget = process.env.NEXT_PUBLIC_API_TARGET || "http://127.0.0.1:25774";

const nextConfig: NextConfig = {
  distDir: "dist",
  ...(isProd ? { output: "export" } : {}),
  productionBrowserSourceMaps: false,
  images: {
    unoptimized: true,
  },
  ...(!isProd
    ? {
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: `${apiTarget}/api/:path*`,
            },
            {
              source: "/themes/:path*",
              destination: `${apiTarget}/themes/:path*`,
            },
            {
              source: "/instance/:path*",
              destination: "/",
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
