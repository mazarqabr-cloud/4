import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Polydev/mobile: keep images local (no remote optimizer dependency).
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
