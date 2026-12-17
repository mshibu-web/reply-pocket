// .env.local を読み込んで、データ分離テストを実行する（npm run test:rls）。
import { spawnSync } from "node:child_process";

const { status } = spawnSync(
  process.execPath,
  ["--env-file=.env.local", "node_modules/vitest/vitest.mjs", "run"],
  { stdio: "inherit", env: { ...process.env, RLS_TEST: "1" } },
);
process.exitCode = status ?? 1;
