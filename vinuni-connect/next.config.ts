import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "21mb" }, // cho phép upload tài liệu tới 20 MB
  },
};

export default nextConfig;
