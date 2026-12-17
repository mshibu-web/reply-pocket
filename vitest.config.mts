import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    passWithNoTests: true,
    // クラウドのDBに接続するテスト（tests/rls）は、npm run test:rls でだけ実行する。
    include: process.env.RLS_TEST
      ? ["tests/rls/**/*.test.ts"]
      : ["src/**/*.test.{ts,tsx}"],
    testTimeout: process.env.RLS_TEST ? 30_000 : 5_000,
    hookTimeout: 30_000,
  },
});
