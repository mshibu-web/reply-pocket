// Supabaseへの接続を「環境変数 → DNS → HTTPS」の順に確認する。
// キー・URL・プロジェクトIDは表示しない。
//   npm run check:connection             すべて確認
//   npm run check:connection -- --network  .env.local なしで、回線とDNSだけ確認
import { lookup, Resolver } from "node:dns/promises";

const networkOnly = process.argv.includes("--network");
let failed = false;

function report(ok, label, detail = "") {
  if (!ok) failed = true;
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? `：${detail}` : ""}`);
}

const errorCode = (error) => error?.cause?.code ?? error?.code ?? error?.name;

const targets = [
  { label: "supabase.com", host: "supabase.com" },
  { label: "api.supabase.com（CLIの接続先）", host: "api.supabase.com" },
];

if (!networkOnly) {
  console.log("[1] 環境変数");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const urlOk = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url);
  const keyOk = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  report(
    urlOk,
    "NEXT_PUBLIC_SUPABASE_URL",
    urlOk ? "" : url ? "形式が違う（末尾の / や /rest/v1 は不要）" : "未設定",
  );
  report(
    keyOk,
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    keyOk ? "" : key ? "sb_publishable_ で始まる値ではない" : "未設定",
  );
  const secretNames = Object.keys(process.env).filter((name) =>
    /^(sb_secret_)/.test(process.env[name] ?? ""),
  );
  report(
    secretNames.length === 0,
    "secret keyが含まれていない",
    secretNames.join(", "),
  );
  if (urlOk) {
    targets.push({
      label: "プロジェクトのURL",
      host: new URL(url).host,
      path: "/auth/v1/health",
      // キーが正しいことも確認するため、200だけを合格にする。
      headers: { apikey: key },
      requireOk: true,
    });
  }
}

console.log("[2] DNS（Windowsの名前解決と、DNSサーバーへの直接問い合わせの比較）");
const publicDns = new Resolver({ timeout: 5000, tries: 2 });
publicDns.setServers(["1.1.1.1", "8.8.8.8"]);
for (const { label, host } of targets) {
  const [os, direct] = await Promise.allSettled([
    lookup(host),
    publicDns.resolve4(host),
  ]);
  const osOk = os.status === "fulfilled";
  const directOk = direct.status === "fulfilled";
  let detail = "";
  if (!osOk) {
    detail = directOk
      ? `Windows側だけ失敗（${errorCode(os.reason)}）→ PCの設定・VPN・DNSの不具合の可能性`
      : `両方失敗（${errorCode(os.reason)}）→ 回線の不具合か、ホスト名の誤りの可能性`;
  } else if (!directOk) {
    detail = "直接の問い合わせは不可（社内回線などで制限される場合がある。問題なし）";
  }
  report(osOk, label, detail);
}

console.log("[3] HTTPS");
for (const { label, host, path = "/", headers, requireOk } of targets) {
  try {
    const response = await fetch(`https://${host}${path}`, {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    const ok = requireOk ? response.ok : response.status < 500;
    report(ok, label, `HTTP ${response.status}`);
  } catch (error) {
    report(false, label, errorCode(error));
  }
}

console.log(failed ? "\n結果：失敗あり" : "\n結果：すべて成功");
process.exitCode = failed ? 1 : 0;
