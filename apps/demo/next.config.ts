import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Noces packages are published as TypeScript sources.
  transpilePackages: ["@noces/core", "@noces/content", "@noces/guests"],
  turbopack: {
    // Packages read this wedding's configuration through "@noces/wedding".
    resolveAlias: { "@noces/wedding": "./wedding.config.ts" },
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
