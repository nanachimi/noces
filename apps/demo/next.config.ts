import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Noces packages are published as TypeScript sources.
  transpilePackages: ["@noces/core"],
};

export default nextConfig;
