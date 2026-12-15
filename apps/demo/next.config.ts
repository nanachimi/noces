import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Every page depends on the wedding of its address (and most on the session): rendered per
  // request, no static shell shared between weddings (decision 28).
  // Noces packages are published as TypeScript sources.
  transpilePackages: ["@noces/ui", "@noces/core", "@noces/content", "@noces/guests"],
  turbopack: {
    // Packages read the modules this app offers through "@noces/app".
    resolveAlias: { "@noces/app": "./noces.config.ts" },
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
