# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト

Reply Pocket：定型文・返信文を登録し、全文・部分・組み合わせでコピーできるWebアプリ。仕様の基準は `REQUIREMENTS.md`。機能に着手する前に該当章を読むこと。

設計は `docs/design.md`、作業の順番と進み具合は `TASKS.md`、開発の記録は `docs/devlog.md`。

現状は、MVPの機能（認証、定型文、カテゴリー、3種類のコピー、検索）とV1の機能まで実装済み。メールでのパスワード再設定は見送り（`docs/design.md` 1章）。Vercelの無料プランにデプロイ済みで、スマホ実機での確認も完了した。総合テストの結果は `docs/test-report.md`、記事用の整理は `docs/article-notes.md`。実装が進んだらこの記述を更新する。

## コマンド

パッケージ管理はnpm。

```bash
npm run dev      # 開発サーバー http://localhost:3000
npm run build    # 本番ビルド（型チェックを含む）
npm run start    # ビルド済みアプリの起動
npm run lint     # ESLint
npx eslint src/app/page.tsx              # 1ファイルだけLint
npm run typecheck                        # ルート型の生成＋型チェック
npm test                                 # 単体テスト（Vitest）。1ファイルだけ：npx vitest run <パス>
npm run test:rls                         # クラウドのDBでデータ分離を確認（テスト用ユーザーA・Bを使用）
npm run build && npm run test:e2e        # E2E（Playwright、本番ビルド）。絞り込み：npm run test:e2e -- -g "<名前>"
E2E_BASE_URL=<公開URL> npm run test:e2e  # 公開URLでE2E（手元のアプリは起動しない）
npm run -s db:types > src/types/database.types.ts   # DBの型を生成
npm run check:connection                 # 環境変数・DNS・HTTPSの確認（値は表示しない）
```

`.env.local` の値は開発者が記入する。`.env` 系ファイルの中身を読み取り・表示しない（`.env.example` は可）。

`npm install` 時に出るESLint 10のpeer dependency警告は、`eslint-config-next` の依存プラグインによる既知のもので、Lintは正常に動く。

## Next.js 16の注意点

学習データと異なるAPIや規約がある。Next.jsのコードを書く前に、導入済みバージョンのドキュメント `node_modules/next/dist/docs/` の該当ページを確認する。

- **Cache Componentsが有効**（`next.config.ts` の `cacheComponents` と `partialPrefetching`）。データ取得は既定で動的になり、`use cache` を付けたものだけがキャッシュされる。
  - `cookies()` などのリクエスト依存データは `<Suspense>` の内側で読む。
  - `use cache` の中では `cookies()` / `headers()` を呼べない。ビルドが通っても実行時に失敗することがあるため、`npm run start` でも確認する。
  - ルートセグメント設定の `runtime` は使えない。
  - 画面遷移後も前の画面のstateが保持される。フォームやダイアログの開閉状態、ログアウト後の表示に注意する。
  - 認証の実装前に `app/guides/authentication-with-cache-components.md` と `app/guides/preserving-ui-state.md` を読む。
- `middleware.ts` は非推奨で、`src/proxy.ts` に置き換わっている。
- Tailwind CSS v4は、PostCSSではなく `next.config.ts` の `@tailwindcss/turbopack` ローダーで動く。`tailwind.config` はなく、テーマは `src/app/globals.css` の `@theme` で定義する。
- `AGENTS.md` の自動生成は `next.config.ts` で意図的に無効化している。

## 認証とDB

- `src/proxy.ts` は入口の案内だけ。各ページと各Server Actionの先頭で `requireUser()`（`src/features/auth/queries.ts`）を必ず呼ぶ。
- DBへは `createSessionClient()`（`src/lib/supabase/session-client.ts`）だけで接続する。secret keyは使わない。`user_id` はDBが自動で入れるため、送らない（列の権限で拒否される）。
- ログイン・ログアウトの後は、`window.location.replace` でページ全体を読み直す。前の利用者の画面が裏に残るのを防ぐため、`redirect()` やルーターでの移動に変えない。
- DBの内容を変えるServer Actionは、最後に `revalidatePath("/", "layout")` を呼ぶ。前に開いた画面に古い内容が残るのを防ぐ。
- 入力や選択のある画面は `FreshOnNavigate` で包む。前の画面のstateが残り、やめた編集が再表示されるため。E2Eでも裏の画面の要素が見つかるので、`filter({ visible: true })` で絞る。
- ブロック分割・検索などの処理は `src/domain/` の純粋な関数に置き、単体テストを付ける。
- 定型文のコピーは `useCopyTemplate()` を使う（使用日時も記録する）。変数がある定型文は `{名前}` のまま送られないよう、ホームでは全文コピーを出さず詳細画面へ案内する。
- 画面の文言では「変数」を使わず「差し替え」と書く。敬称は定型文ごとの設定（`honorific`）で、名前の項目に自動で付ける。重複を防ぐ規則は `src/domain/variables.ts` の `fillVariables` にまとめ、プレビューとコピーの両方で使う。
- `block_breaks` は「新しいブロックが始まる行の番号」。nullは空行での自動分割。本文を変えると行がずれるため、編集画面で自動に戻す。
- E2Eの後始末（`cleanUp`）は名前の前方一致で削除する。ユーザーAには開発者のデータがあるため、`E2E ` で始まらない名前のデータをAに作らない。
- 定型文の並び順は `sort_order`（nullが先頭、次に登録の新しい順）。並び替えは全体の順番を `reorder_templates` に送るため、ユーザーAで並び替えると開発者のデータの番号も変わる。並び替えのE2EはユーザーBで行う。
- 新しいテーブルや列には、RLSに加えて `authenticated` へのGRANTを明示する。ないと権限エラー（42501）になる。
- マイグレーションは `npx supabase db push --remote --dry-run` で接続先が `reply-pocket` であることを確かめ、承認を得てから適用する。

## デプロイ

- VercelはGitHubと連携しており、`main` へのプッシュは本番への反映になる。プッシュの前に承認を得る。
- Vercelの環境変数は `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` の2つだけ（本番用）。
- `vercel link` は `.env.local` を書き換えることがある。このフォルダーでは実行せず、別に取得した複製で行う。

## 設計上の制約

複数の機能にまたがる、`REQUIREMENTS.md` の要点。

- **データ分離**：利用者ごとのデータは、画面側の絞り込みだけでなくSupabaseのRLSで分離する。認証情報や個人別データを共有キャッシュ（`use cache`）に載せない。
- **原文の維持**：全文コピーは、絵文字・改行・空行を含めて登録時の文章と完全に一致させる。ブロックは空行で自動分割し、組み合わせコピーは選択順ではなく元の順序で結合する。
- **カテゴリー**は最大2階層。カテゴリーを削除しても定型文を意図せず消さない。
- **画面の役割**：全文コピーはホーム画面で完結させ、部分コピーや変数入力は詳細画面に集約する。スマートフォンの操作性を優先する。
- **配色**は9章のPeach Coralを使う。メインカラー `#FFAE96` に白文字を載せるとコントラストが不足する（約1.8:1）ため、文字は `#493D39` にする。
- **範囲**：MVPを優先し、その後V1.0。V2.0と14章の項目は実装しない。

## 進め方

15章のルールに従う。

- Plan Modeで設計し、承認後に実装する。承認済みの計画内では細かな確認をせず、エラーの調査・修正・再テストまで自律的に進める。
- 要件変更、重要な設計変更、費用の発生、外部サービスの設定、破壊的操作は、確認事項をまとめて事前に確認する。
- 各工程の完了時に、実施内容・全体の進捗率・次の工程を日本語で報告し、未実装・未確認の項目を明示する。
- つまずいた点、解決方法、効率化できた点、前回から改善した点を記録する（`docs/devlog.md`。公開されるため、キー・メールアドレス・プロジェクトIDは書かない）。
- 機密情報（APIキー、パスワード、Supabaseのsecret key / service_roleキーなど）をGitHubに公開しない。値は `.env.local` とVercelの環境変数で管理し、コミット前に差分に含まれていないか確認する。
