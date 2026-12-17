# Reply Pocket 設計書

承認済みの実装計画（2026-12-17）のうち、設計の内容をまとめたもの。仕様の基準は[REQUIREMENTS.md](../REQUIREMENTS.md)、作業の順番と進み具合は[TASKS.md](../TASKS.md)、開発の記録は[devlog.md](devlog.md)。

## 1. 決定事項

### 確認して決めたこと

| 項目 | 決定 | 補足 |
|---|---|---|
| Supabaseの枠 | 無料プランの枠（稼働中2つまで）の中で使う | 別プロジェクトの開発用DBを一時停止して確保 |
| 新規登録 | 確認メールなしで公開 | 費用0円。他人や誤ったアドレスでも登録できる弱点は残る。悪用時は管理画面で新規登録を停止する |
| カテゴリー削除 | 子があれば削除不可。子がなければ削除でき、定型文は「未分類」へ | DBの制約でも保証する |

### 計画の承認で確定したこと

| 項目 | 決定 | 理由 |
|---|---|---|
| カテゴリー設定 | 任意。親・子のどちらにも登録可。親で絞り込むと子の分も表示 | 登録の手間を減らす |
| 手動ブロック分割（V1） | 本文は原文のまま保存し、区切り位置だけを別の列に持つ。本文を編集したら自動分割に戻し、画面で知らせる | 全文コピーと原文の一致を保てる |
| 変数の省略（V1） | 書式は`{名前}`（全角の｛｝も可）。変数のある定型文は、ホームに「入力してコピー」を表示して詳細画面へ案内する。未入力は空文字にし、コピー前にプレビューで見せる。`{名前}様`のような敬称は、変数側に含めて入力する | 「様」だけが残るのを、複雑な自動処理なしで防げる |
| パスワード再設定（V1） | **今回は見送り、ログイン中のパスワード変更を設定画面に置く** | メールが一般の利用者に届かないため。届かない機能は画面に出さない |
| 記録の保存先 | `docs/devlog.md` | 公開する記事のもとにする |

## 2. システム構成

```
ブラウザ（PC・スマホ）
  │ 画面表示・Server Action（HTTPS）     コピーはClipboard APIで端末内だけで完結
Next.js 16（Vercel）
  ├ proxy.ts        ログイン状態の更新と画面の案内（安全性はこれに頼らない）
  ├ Server Component / Server Action   毎回、本人確認と入力検証
  │ 利用者本人の権限（publishable key + ログインCookie）
Supabase（無料・東京）  Auth ／ PostgreSQL + RLS
```

- **secret keyは使わない。** RLSを迂回する経路がなくなり、漏えい時の被害も防げる。
- ブラウザからDBへは直接通信しない。ログインCookieは`httpOnly`にする。
- 個人データに`use cache`を使わない。データ取得は`<Suspense>`の内側で行う。
- 追加パッケージ：`zod`、開発用に`supabase`（CLI）・`vitest`・`@playwright/test`。UIライブラリは使わない。

## 3. ディレクトリ構成

```
src/
├ proxy.ts
├ app/
│ ├ (auth)/login, signup
│ ├ (app)/page.tsx                    ホーム
│ ├ (app)/templates/new, [id], [id]/edit
│ ├ (app)/categories, settings
│ ├ (app)/welcome                     V1：初期テンプレート
│ └ manifest.ts                       V1：PWA
├ features/{auth,templates,categories}/   画面部品・actions.ts・queries.ts・schema.ts
├ domain/                            画面とDBに依存しない純粋な関数＋単体テスト
│   blocks.ts（分割・結合） search.ts（検索） variables.ts（V1）
├ components/ui/                     Button・Card・Toast・ConfirmDialog など
├ lib/supabase/                      config.ts・session-client.ts・refresh-session.ts
└ types/database.types.ts            CLIで自動生成
supabase/migrations/    scripts/check-connection.mjs    tests/（RLS・E2E）
docs/design.md  docs/devlog.md  TASKS.md  .env.example
```


## 4. データベース設計

**categories**

| 列 | 内容 |
|---|---|
| `id` uuid / `user_id` uuid | 主キー／所有者（既定値`auth.uid()`、アカウント削除で連動削除） |
| `parent_id` uuid null | 親カテゴリー。nullなら親 |
| `name` text | 1〜30文字。同じ階層での重複不可 |
| `sort_order` int | 並び順（操作画面はV1） |
| `created_at` / `updated_at` | |

**templates**

| 列 | 内容 |
|---|---|
| `id` / `user_id` | 同上 |
| `category_id` uuid null | nullは「未分類」 |
| `title` text / `body` text | 1〜100文字／1〜5,000文字。本文は原文のまま |
| `created_at` / `updated_at` | |
| V1で追加 | `is_favorite`、`last_used_at`、`variables_enabled`（既定false）、`block_breaks int[]`（新しいブロックが始まる行の番号。nullは自動分割） |

- **他人のカテゴリーを参照できない**：外部キーを`(category_id, user_id)`と`(parent_id, user_id)`の組にする。
- **定型文を消さない**：カテゴリー削除時は`on delete set null (category_id)`。子がある親は`on delete restrict`で拒否する。
- **最大2階層**：トリガーで「親に親がある」「子を持つカテゴリーを子にする」を拒否する。
- V1の列は、その機能に着手するときに別のマイグレーションで追加する。

## 5. 認証・RLS・データ分離

1. `proxy.ts`：`getClaims()`で署名を検証し、セッションを更新して案内する。
2. 各ページ・Server Action：先頭で必ず本人確認する。`user_id`は画面から受け取らない。
3. DB：全テーブルでRLSを有効にし、select / insert / update / deleteを`(select auth.uid()) = user_id`に限る。

- **GRANTを明示する**：新しいSupabaseプロジェクトでは、テーブルが自動ではAPIに公開されない。`authenticated`にだけ必要な権限を与え、`anon`には与えない。`user_id`は更新不可にする。（未設定だと権限エラーになり、接続トラブルと誤認しやすい）
- パスワードは8文字以上。ログイン失敗時は、メールとパスワードのどちらが違うかを示さない。
- **ログアウト**：Cache Componentsでは前の画面が裏に残るため、ページ全体を読み直して個人データを消す。

## 6. 画面・機能

```
/login ⇄ /signup → / ホーム ┬ /templates/new
                            ├ /templates/[id] → /templates/[id]/edit
                            └ /settings → /categories
```

未ログインなら`/login`へ、ログイン済みで`/login`を開いたら`/`へ移る。

| 機能 | 実装方法 |
|---|---|
| 全文コピー | カードのボタン1回で`navigator.clipboard.writeText(body)`。失敗時は本文を選択状態で表示し、手動コピーを促す |
| 自動ブロック分割 | `domain/blocks.ts`。空行（空白だけの行を含む）で分け、元の文章中の位置で管理する |
| 部分・組み合わせ | ブロックをタップで選択し、画面下の「選択した○件をコピー」で実行。**元の順序**で結合し、隣り合うブロックは元の改行を維持、離れたブロックは空行1つでつなぐ |
| 原文の維持 | 前後の空白を削らない。ブラウザの送信時に改行がCRLFへ変わるため、保存時にLFへ統一する |
| 検索・絞り込み | 一覧を取得してブラウザ内で即時検索。全角・半角と大文字・小文字を区別しない。空白区切りはAND |
| 同期 | DBを唯一の保存先とし、画面に戻ったときに最新を再取得する |
| 入力・削除 | zodで検証（画面とサーバーで共用）。エラーは項目のそばに日本語で表示し、入力は消さない。削除は確認ダイアログを出す |
| 使用日時（V1） | コピー成功後に裏で更新し、失敗してもコピーは成功扱いにする |
| 初期テンプレート（V1） | データが0件のときホームから案内。例文は`domain/`に定数で持つ |

検索をブラウザ内で行うのは、数百件規模なら速く実装も簡単なため。APIの1回の取得上限は既定で1,000件なので、超える場合はサーバー検索に変える。

### UI設計（Peach Coral）

| 用途 | 色 |
|---|---|
| 背景／カード | `#FFF5F1`／`#FFFFFF` |
| 主ボタン | `#FFAE96`＋文字`#493D39`（約6:1。白文字は約1.8:1で不可） |
| 選択中・タグ | `#FFE0D5`＋文字`#75483C` |
| 削除・エラー | 濃い赤を1色追加（4.5:1以上）。メインカラーと区別する |

- 色は`globals.css`の`@theme`で一元管理する。ダークモードは設けない。フォントはNoto Sans JP。
- スマホは1列。画面下にホーム・新規登録・設定を固定する。PCは左にカテゴリー、右にカード一覧。
- ボタンの高さは44px以上、角丸は12〜16px。選択状態は色だけでなくチェック印でも示す。

## 7. テスト計画（完成の確認）

| 種類 | 内容 |
|---|---|
| 単体（Vitest） | 分割・結合・検索・変数。絵文字（結合文字を含む）、CRLF、連続する空行、先頭・末尾の空行 |
| DB・RLS | A・Bの相互の読み書き、他人のカテゴリーの指定、3階層目、子がある親の削除、削除後の未分類への移動 |
| E2E（Playwright） | 登録 → 検索 → 3種類のコピー → クリップボードの内容が期待どおり。PC幅とスマホ幅 |
| 手動 | 実機のスマホでのコピーと貼り付け、PCとスマホの同期、別アカウントへの切り替え後に前の人のデータが見えないこと |
| 静的・本番 | `npm run lint`、`npx next typegen && npx tsc --noEmit`、`npm run build`、`npm run start`、公開URLでの一連の操作 |
| 公開前 | 全履歴の機密情報と個人のメールアドレスの検査 |

テスト用アカウントA・Bは管理画面で開発者が作り、認証情報は`.env.local`にだけ置く。

## 8. 残るリスク

- **無料プランの停止**：Supabaseは約1週間使わないと停止し、公開URLも使えなくなる。管理画面から再開できる。READMEにも書く。
- **Vercelの無料プラン**は個人・非商用向け。販売業務で本格的に使う場合は規約の確認が必要。
- **退会機能は要件にない**：公開後に削除を求められたら、管理画面で対応する。
- **`REQUIREMENTS.md`のペルソナ欄**は公開すると誰でも読める。公開前に、残すか直すかを確認する。
