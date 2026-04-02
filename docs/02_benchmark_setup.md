# 02: 公平な比較のためのベンチマーク構成案

本セクションでは、Vitest, Bun, Playwright を同一条件下で比較するための、再現可能なリポジトリ構成とテスト手法を提案します。

## 1. 推奨リポジトリ構成 (Testing Benchmark Repo)

各ツールの特性を活かしつつ、同じロジック・コンポーネントをテストできるよう **Monorepo (pnpm workspaces)** 構成を推奨します。

```text
benchmark-root/
├── package.json
├── pnpm-workspace.yaml
├── shared-logic/           # テスト対象の純粋な TypeScript ロジック
│   ├── src/math.ts
│   └── src/string.ts
├── shared-components/      # テスト対象の UI コンポーネント (React/Vue等)
│   └── src/Button.tsx
├── runner-vitest/          # Vitest 実行用パッケージ
│   ├── vitest.config.ts
│   └── tests/              # 共有ソースを import してテスト
├── runner-bun/             # Bun 実行用パッケージ
│   └── tests/              # bun:test を使用
└── runner-playwright/      # Playwright 実行用パッケージ
    ├── playwright.config.ts
    ├── playwright/         # CT テンプレート (index.html / index.tsx)
    └── tests/              # Playwright CT を使用
```

## 2. ベンチマーク・シナリオの設計

公平な比較のため、以下の 3 つのカテゴリで計測を行います。

### シナリオ A: 大量ロジックテスト (Pure TS)
- **内容**: 1,000 個の数学的計算や文字列処理のテストケース。
- **目的**: 純粋な実行エンジンの速度（Node.js vs Bun）を計測。
- **対象**: Vitest (Node), Bun test.

### シナリオ B: コンポーネント・マウント (Browser)
- **内容**: ボタンクリックやフォーム入力を含む 100 個の UI コンポーネントテスト。
- **目的**: ブラウザ起動オーバーヘッドと HMR の速度を計測。
- **対象**: Vitest (Browser Mode), Playwright CT.

### シナリオ C: コールドスタート & CI 実行
- **内容**: `npm install` から全テスト完了までの時間。
- **目的**: CI パイプライン全体での「待ち時間」を計測。
- **対象**: 全ツール。

## 3. 実測データの取得方法

### 実行時間の計測 (CLI)
標準的な `time` コマンドではなく、各ランナーの組み込みレポート機能を使用し、複数回実行（N=5）の平均値を取ります。

```bash
# Vitest
npx vitest run --reporter=json > vitest-results.json

# Bun
bun test --reporter=json > bun-results.json

# Playwright
npx playwright test --reporter=json > pw-results.json
```

### メモリ消費量の監視
UNIX の `/usr/bin/time -v` または Docker のリソース制限下での成功率を確認し、CI での OOM (Out of Memory) リスクを評価します。

## 4. 再現性のための注意点
- **ハードウェア**: 同一の CPU 数、メモリ容量（例: GitHub Actions の標準 Runner）で実行すること。
- **キャッシュの排除**: `node_modules` のキャッシュや Vitest の `transform` キャッシュをクリアした状態でコールドスタートを計測すること。
- **バージョン固定**: `package.json` でパッチバージョンまで固定すること。
