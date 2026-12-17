import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
// 公開URLを確認するときだけ指定する。指定すると、手元のアプリは起動しない。
const deployedUrl = process.env.E2E_BASE_URL;

// 認証情報が記録に残らないよう、トレース・画像・動画・HTMLレポートは使わない。
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  // Supabaseのログイン回数の制限を避けるため、順番に実行する。
  workers: 1,
  reporter: "list",
  use: {
    baseURL: deployedUrl ?? `http://localhost:${PORT}`,
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  projects: [
    { name: "pc", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // 本番と同じ動作で確認するため、ビルド済みのアプリを使う（先に npm run build）。
  webServer: deployedUrl
    ? undefined
    : {
        command: `npm run start -- -p ${PORT}`,
        port: PORT,
        reuseExistingServer: false,
      },
});
