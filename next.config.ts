import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AI エージェント向けファイル(AGENTS.md)の自動生成を無効化
  agentRules: false,
  experimental: { agentUpgrade: false },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
