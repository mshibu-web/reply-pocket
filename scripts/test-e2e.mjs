// .env.local を読み込んで、E2Eテストを実行する（npm run test:e2e。先に npm run build）。
import { spawnSync } from "node:child_process";

const { status } = spawnSync(
  process.execPath,
  [
    "--env-file=.env.local",
    "node_modules/@playwright/test/cli.js",
    "test",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
process.exitCode = status ?? 1;
