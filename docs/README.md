# TypeScript テストフレームワーク比較レポート (2026年版)

## 概要
本ディレクトリは、2026年時点における TypeScript 開発の主要なテストフレームワーク（Vitest, Bun, Playwright）の動向、関心、および技術選定基準をまとめたレポート群です。

## レポート一覧

1. [**01_overview.md**](./01_overview.md)
   - 2026年のテスト景気と調査の背景。なぜ今この比較が必要なのか。
2. [**02_benchmark_setup.md**](./02_benchmark_setup.md)
   - 公平な比較のためのリポジトリ構成案。再現性の高いベンチマーク手法。
3. [**03_framework_comparison.md**](./03_framework_comparison.md)
   - Vitest vs Bun vs Playwright の詳細な機能・性能・エコシステム比較。
4. [**04_strategic_choice.md**](./04_strategic_choice.md)
   - プロジェクトの性質に応じた戦略的技術選定のガイドライン。
5. [**05_ai_readiness_and_codegen.md**](./05_ai_readiness_and_codegen.md)
   - AI によるテストコード生成の容易さと、コンテキスト共有の親和性。
6. [**06_self_healing_and_diagnostics.md**](./06_self_healing_and_diagnostics.md)
   - テスト失敗時の AI による自己修復（Self-healing）能力とデバッグ情報の質。

## システム概念図 (Testing Pyramid 2026)

```mermaid
graph TD
    subgraph Browser_Testing [Browser Environment]
        P_CT[Playwright CT]
        V_BM[Vitest Browser Mode]
    end

    subgraph Node_Bun_Testing [Native / Node Environment]
        B_T[Bun Test]
        V_N[Vitest Node Mode]
    end

    E2E[Playwright E2E] --- P_CT
    P_CT --- V_BM
    V_BM --- V_N
    V_N --- B_T

    style E2E fill:#fce4ec,stroke:#c2185b
    style Browser_Testing fill:#e3f2fd,stroke:#1565c0
    style Node_Bun_Testing fill:#e8f5e9,stroke:#2e7d32
```

---
*最終更新日: 2026年3月17日*
*分析・生成: Gemini CLI*
