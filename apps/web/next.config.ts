import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gói core viết bằng TypeScript thuần, để Next tự biên dịch.
  transpilePackages: ["@scamlens/core"],
};

export default nextConfig;
