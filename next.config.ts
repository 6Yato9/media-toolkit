import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  // Disable API routes when building for Electron
  trailingSlash: true,
};

export default nextConfig;
