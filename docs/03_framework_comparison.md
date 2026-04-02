# 03: Vitest vs Bun vs Playwright 詳細比較

2026年時点の主要な 3 ツールの機能を、多角的な視点から比較します。

## 1. 機能・特性マトリクス

| 項目 | **Vitest (v4.x)** | **Bun test** | **Playwright (2026)** |
| :--- | :--- | :--- | :--- |
| **主な実行環境** | Node.js / Browser | Bun Runtime | Browser (Chromium/etc) |
| **テストスタイル** | BDD (describe/it) | BDD (describe/it) | BDD / Page Object |
| **モック機能** | `vi.mock` (高機能) | `mock()` (シンプル) | Fixtures / API Mocking |
| **ブラウザ検証** | Browser Mode (Native) | 実質非対応 | Native (E2E & CT) |
| **スナップショット** | 対応 (画像/インライン) | 対応 (インライン) | 対応 (画像/PDF) |
| **カバレッジ** | V8 / Istanbul | Built-in (High speed) | 外部連携が必要 |

## 2. 実行速度の傾向（定性的評価）

1. **Bun test (王者)**: 
   Zig 言語によるネイティブ実装の恩恵で、ロジックテストにおいては Vitest の 3〜10倍 高速です。特に `bun install` 自体が速いため、CI の総実行時間で圧倒的優位に立ちます。
2. **Vitest Browser Mode (体験の極地)**: 
   Vite の HMR (Hot Module Replacement) を利用しており、ブラウザ内でのテスト更新が一瞬で反映されます。「ブラウザで動かしている」ことを意識させない開発体験が最大の特徴です。
3. **Playwright (信頼の番人)**: 
   起動は最も低速ですが、ブラウザ制御の正確性と分離レベルは最高です。他ツールが苦手とするマルチウィンドウ、iframe、Web Auth 認証などの複雑なシナリオを唯一確実にテストできます。

## 3. エコシステムと成熟度

### Vitest: 「フロントエンド開発の標準」
Vite ユーザーであれば、設定の 90% をアプリと共有できます。Storybook や Nuxt, SvelteKit との統合が最も進んでおり、Web フロントエンド開発において「選ばない理由がない」状態です。

### Bun: 「バックエンドとツールの救世主」
API サーバー、CLI ツール、スクリプトのテストにおいて、設定不要 (Zero-config) で動く快適さは唯一無二です。ランタイムの互換性（Node.js API の網羅率）が 2026年時点で 99% を超え、実用性が飛躍的に向上しました。

### Playwright: 「QA と E2E の終着点」
単なる「テスターのためのツール」から、Playwright CT の進化により「開発者が UI のバグを殺すためのツール」へと昇華しました。Trace Viewer による視覚的なデバッグ体験は、他ツールの追随を許しません。

## 4. 2026年の注目機能：Native Visual Regression
Vitest 4.0 と Playwright の両者が、クラウドサービス不要の「ネイティブ画像比較」を安定化させました。
- **Vitest**: ユニットテストの一環として、小規模なコンポーネントの見た目をチェック。
- **Playwright**: フルスクリーン、レスポンシブ、アニメーションを含む動的な UI の整合性をチェック。
この「使い分け」が、2026年の QA 戦略の肝となっています。
