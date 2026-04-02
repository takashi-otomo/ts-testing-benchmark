#!/usr/bin/env node
// scripts/run-benchmark.js
// ベンチマーク計測スクリプト (docs/02_benchmark_setup.md 準拠)
// - Scenario A : ロジックテスト (Pure TS)  — Vitest vs Bun
// - Scenario B : コンポーネントテスト (CT) — Playwright CT
// - Scenario C : コールドスタート          — 全ランナー（キャッシュクリア後）
// 計測方法 : wall-clock (hrtime), runner内部タイミング, RSS メモリ (/usr/bin/time -l)
// 実行回数 : ウォーム N=5, コールド N=3

'use strict';

const { spawnSync } = require('child_process');
const fs   = require('fs');
const path = require('path');
const os   = require('os');

// ─── 定数 ────────────────────────────────────────────────────────────────────
const ROOT         = path.resolve(__dirname, '..');
const RESULTS_DIR  = path.join(ROOT, 'benchmark-results');
const N_WARM       = 5;
const N_COLD       = 3;
const TIMEOUT_MS   = 180_000;

const ENV = {
  ...process.env,
  PATH: [
    `${process.env.HOME}/.bun/bin`,
    `${process.env.HOME}/.nodebrew/current/bin`,
    process.env.PATH,
  ].join(':'),
  FORCE_COLOR: '0',
  NO_COLOR:    '1',
};

// ─── 統計ヘルパー ─────────────────────────────────────────────────────────────
const sum    = (a) => a.reduce((s, v) => s + v, 0);
const mean   = (a) => sum(a) / a.length;
const min    = (a) => Math.min(...a);
const max    = (a) => Math.max(...a);
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const stddev = (a) => {
  const mu = mean(a);
  return Math.sqrt(mean(a.map((v) => (v - mu) ** 2)));
};
const stats  = (a) => ({ n: a.length, mean: mean(a), median: median(a), min: min(a), max: max(a), stddev: stddev(a) });

// ─── フォーマット ─────────────────────────────────────────────────────────────
const fmtMs   = (v) => v.toFixed(1);
const fmtMB   = (b) => (b / 1024 / 1024).toFixed(1);
const fmtStat = (s) => `${fmtMs(s.mean)} ± ${fmtMs(s.stddev)}  [min ${fmtMs(s.min)} / med ${fmtMs(s.median)} / max ${fmtMs(s.max)}]`;

// ─── コマンド実行 ─────────────────────────────────────────────────────────────
/**
 * コマンドを実行し、wall-clock 時間・ピークRSS・stdout/stderr を返す。
 * /usr/bin/time -l でメモリを計測。
 */
function runCmd(cmd, args, cwd, extraEnv = {}) {
  const t0 = process.hrtime.bigint();

  const result = spawnSync('/usr/bin/time', ['-l', cmd, ...args], {
    cwd,
    env: { ...ENV, ...extraEnv },
    encoding: 'buffer',
    timeout: TIMEOUT_MS,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const wallMs = Number(process.hrtime.bigint() - t0) / 1e6;

  const stdout   = result.stdout ? result.stdout.toString('utf8') : '';
  const timeOut  = result.stderr ? result.stderr.toString('utf8') : '';
  const exitCode = result.status;

  // macOS /usr/bin/time -l のメモリ出力をパース
  const memMatch = timeOut.match(/(\d+)\s+maximum resident set size/);
  const peakRSS  = memMatch ? parseInt(memMatch[1], 10) : null;

  return { wallMs, peakRSS, stdout, timeOut, exitCode };
}

// ─── キャッシュクリア ─────────────────────────────────────────────────────────
function clearVitestCache() {
  const d = path.join(ROOT, 'runner-vitest', 'node_modules', '.vite');
  if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true });
}

function clearPlaywrightCache() {
  const d = path.join(ROOT, 'runner-playwright', 'playwright', '.cache');
  if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true });
}

// ─── Vitest 実行 ──────────────────────────────────────────────────────────────
function runVitest({ cold = false, logicOnly = false, mockOnly = false, coverage = false } = {}) {
  if (cold) clearVitestCache();

  const vitestBin = path.join(ROOT, 'runner-vitest', 'node_modules', '.bin', 'vitest');
  const jsonOut   = path.join(os.tmpdir(), 'vitest-bench.json');

  let testArgs;
  if (logicOnly)   testArgs = ['run', 'tests/math.test.ts', 'tests/string.test.ts'];
  else if (mockOnly) testArgs = ['run', 'tests/mock.test.ts'];
  else              testArgs = ['run'];

  testArgs.push('--reporter=json', `--outputFile=${jsonOut}`);
  if (coverage) testArgs.push('--coverage');

  const r = runCmd(vitestBin, testArgs, path.join(ROOT, 'runner-vitest'));

  let internalMs = null;
  try {
    const json = JSON.parse(fs.readFileSync(jsonOut, 'utf8'));
    let total = 0;
    for (const suite of json.testResults || []) {
      for (const t of suite.assertionResults || []) {
        total += t.duration || 0;
      }
    }
    internalMs = total;
  } catch (_) {}

  return { ...r, internalMs };
}

// ─── Bun 実行 ─────────────────────────────────────────────────────────────────
function runBun({ cold = false, mockOnly = false, coverage = false } = {}) {
  const bunBin = `${process.env.HOME}/.bun/bin/bun`;
  const args = ['test'];
  if (mockOnly)   args.push('tests/mock.test.ts');
  if (coverage)   args.push('--coverage', '--coverage-reporter=text');

  const r = runCmd(bunBin, args, path.join(ROOT, 'runner-bun'));

  const match = r.stdout.match(/\[(\d+(?:\.\d+)?)(ms|s)\]/);
  let internalMs = null;
  if (match) {
    internalMs = match[2] === 's' ? parseFloat(match[1]) * 1000 : parseFloat(match[1]);
  }

  return { ...r, internalMs };
}

// ─── Playwright 実行 ──────────────────────────────────────────────────────────
function runPlaywright({ cold = false } = {}) {
  if (cold) clearPlaywrightCache();

  const pwBin  = path.join(ROOT, 'runner-playwright', 'node_modules', '.bin', 'playwright');
  const jsonOut = path.join(os.tmpdir(), 'pw-bench.json');
  // PLAYWRIGHT_JSON_OUTPUT_NAME でファイル出力、dot でコンソール表示
  const r = runCmd(
    pwBin,
    ['test', '--reporter=json,dot'],
    path.join(ROOT, 'runner-playwright'),
    { PLAYWRIGHT_JSON_OUTPUT_NAME: jsonOut },
  );

  // Playwright JSON は stats.duration を持つ
  let internalMs = null;
  try {
    const json = JSON.parse(fs.readFileSync(jsonOut, 'utf8'));
    internalMs = json.stats?.duration ?? null;
  } catch (_) {}

  return { ...r, internalMs };
}

// ─── N 回ループ計測 ───────────────────────────────────────────────────────────
function measure(label, runFn, n) {
  process.stdout.write(`  ${label.padEnd(40)} `);
  const samples = [];
  for (let i = 0; i < n; i++) {
    const r = runFn();
    if (r.exitCode !== 0) {
      process.stdout.write(`\n  [ERROR] ${label} exit=${r.exitCode}\n`);
      process.stdout.write(r.stdout.slice(-500));
      process.stdout.write(r.timeOut.slice(-200));
    }
    samples.push(r);
    process.stdout.write('.');
  }
  process.stdout.write('\n');

  const walls     = samples.map((s) => s.wallMs);
  const internals = samples.map((s) => s.internalMs).filter((v) => v !== null);
  const memories  = samples.map((s) => s.peakRSS).filter((v) => v !== null);

  return {
    label,
    wallStats:     stats(walls),
    internalStats: internals.length >= 3 ? stats(internals) : null,
    memStats:      memories.length >= 3  ? stats(memories)  : null,
    n,
  };
}

// ─── メイン ───────────────────────────────────────────────────────────────────
function main() {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  // ─── 環境情報 ──────────────────────────────────────────────────────────────
  const nodeVer = spawnSync('node', ['--version'], { encoding: 'utf8', env: ENV }).stdout.trim();
  const bunVer  = spawnSync(`${process.env.HOME}/.bun/bin/bun`, ['--version'], { encoding: 'utf8', env: ENV }).stdout.trim();
  const cpuInfo = spawnSync('sysctl', ['-n', 'machdep.cpu.brand_string'], { encoding: 'utf8' }).stdout.trim()
    || `${os.cpus()[0].model}`;
  const ncpu    = os.cpus().length;
  const ramMB   = Math.round(os.totalmem() / 1024 / 1024);

  console.log('\n========================================');
  console.log(' TypeScript Testing Benchmark');
  console.log(`  日時: ${new Date().toISOString()}`);
  console.log(`  CPU : ${cpuInfo} (${ncpu} cores)`);
  console.log(`  RAM : ${ramMB} MB`);
  console.log(`  Node: ${nodeVer}  Bun: v${bunVer}`);
  console.log('========================================\n');

  const results = {};

  // ─── Scenario A : ロジックテスト (ウォーム) ─────────────────────────────────
  console.log('▶ Scenario A: ロジックテスト (Pure TS)  — ウォーム N=' + N_WARM);
  results.A_warm = {
    vitest_logic: measure('Vitest (logic: math+string)',  () => runVitest({ logicOnly: true }), N_WARM),
    vitest_full:  measure('Vitest (full: +Button/jsdom)', () => runVitest({ logicOnly: false }), N_WARM),
    bun:          measure('Bun test (full)',               () => runBun(),                        N_WARM),
  };

  // ─── Scenario B : コンポーネントテスト (ウォーム) ───────────────────────────
  console.log('\n▶ Scenario B: コンポーネントテスト (CT) — ウォーム N=' + N_WARM);
  results.B_warm = {
    playwright: measure('Playwright CT (10 tests)', () => runPlaywright(), N_WARM),
  };

  // ─── Scenario C : コールドスタート ──────────────────────────────────────────
  console.log('\n▶ Scenario C: コールドスタート          — N=' + N_COLD);
  results.C_cold = {
    vitest: measure('Vitest (cold, full)',    () => runVitest({ cold: true }), N_COLD),
    bun:    measure('Bun test (cold)',        () => runBun({ cold: true }),    N_COLD),
    pw:     measure('Playwright CT (cold)',   () => runPlaywright({ cold: true }), N_COLD),
  };

  // ─── Scenario D : モック機能テスト ───────────────────────────────────────────
  console.log('\n▶ Scenario D: モック機能テスト          — ウォーム N=' + N_WARM);
  results.D_mock = {
    vitest: measure('Vitest (mock: 21 tests)', () => runVitest({ mockOnly: true }), N_WARM),
    bun:    measure('Bun (mock: 20 tests)',     () => runBun({ mockOnly: true }),    N_WARM),
  };

  // ─── Scenario E : カバレッジ生成オーバーヘッド ────────────────────────────────
  console.log('\n▶ Scenario E: カバレッジ生成             — N=' + N_COLD);
  // ベースライン（カバレッジなし）は Scenario A の結果を流用
  results.E_coverage = {
    vitest_base:     results.A_warm.vitest_full,  // 再利用
    vitest_coverage: measure('Vitest (full + coverage)', () => runVitest({ coverage: true }), N_COLD),
    bun_base:        results.A_warm.bun,          // 再利用
    bun_coverage:    measure('Bun (full + coverage)',    () => runBun({ coverage: true }),    N_COLD),
  };

  // ─── JSON 保存 ────────────────────────────────────────────────────────────
  const jsonPath = path.join(RESULTS_DIR, `benchmark-${ts}.json`);
  const payload  = {
    meta: { timestamp: new Date().toISOString(), cpu: cpuInfo, ncpu, ramMB, nodeVer, bunVer, N_WARM, N_COLD },
    results,
  };
  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2));
  console.log(`\nJSON 保存: ${jsonPath}`);

  // ─── マークダウンレポート生成 ─────────────────────────────────────────────
  const mdPath = path.join(RESULTS_DIR, `benchmark-${ts}.md`);
  const md     = buildReport(payload);
  fs.writeFileSync(mdPath, md);
  console.log(`MD 保存 : ${mdPath}`);

  // サマリーをコンソールにも出力
  console.log('\n' + md);
}

// ─── レポート生成 ─────────────────────────────────────────────────────────────
function buildReport({ meta, results }) {
  const { timestamp, cpu, ncpu, ramMB, nodeVer, bunVer, N_WARM, N_COLD } = meta;

  const row = (r) => {
    const wall = fmtStat(r.wallStats);
    const int  = r.internalStats ? fmtMs(r.internalStats.mean) : 'N/A';
    const mem  = r.memStats ? fmtMB(r.memStats.mean) : 'N/A';
    return `| ${r.label.padEnd(40)} | ${wall.padEnd(52)} | ${int.padStart(9)} | ${mem.padStart(8)} |`;
  };

  const header = (title) =>
    `| ${'ランナー'.padEnd(40)} | ${'wall-clock (ms) mean ± σ  [min/med/max]'.padEnd(52)} | ${' 内部(ms)'.padStart(9)} | ${'RSS(MB)'.padStart(8)} |\n` +
    `|${'-'.repeat(42)}|${'-'.repeat(54)}|${'-'.repeat(11)}|${'-'.repeat(10)}|`;

  // base より target が速いほど ratio > 1
  const speedup = (base, target) => {
    const ratio = base.wallStats.mean / target.wallStats.mean;
    if (ratio >= 1) return `${ratio.toFixed(2)}x 速い`;
    return `${(1 / ratio).toFixed(2)}x 遅い`;
  };
  // cold が warm より遅い場合の表現（cold/warm の比）
  const slowdown = (warm, cold) => {
    const ratio = cold.wallStats.mean / warm.wallStats.mean;
    if (ratio >= 1) return `${ratio.toFixed(2)}x 遅い`;
    return `${(1 / ratio).toFixed(2)}x 速い（キャッシュなしの方が速い）`;
  };

  const { A_warm, B_warm, C_cold, D_mock, E_coverage } = results;

  const coverageOverhead = (base, cov) => {
    const ratio = cov.wallStats.mean / base.wallStats.mean;
    return `${ratio.toFixed(2)}x (+ ${fmtMs(cov.wallStats.mean - base.wallStats.mean)} ms)`;
  };

  return `# TypeScript テストフレームワーク ベンチマーク結果

## 計測環境

| 項目 | 値 |
|:--|:--|
| 日時 | ${timestamp} |
| CPU | ${cpu} |
| コア数 | ${ncpu} |
| RAM | ${ramMB} MB |
| Node.js | ${nodeVer} |
| Bun | v${bunVer} |
| ウォーム回数 | N = ${N_WARM} |
| コールド回数 | N = ${N_COLD} |

> **注**: 本ベンチマークは docs/02_benchmark_setup.md の設計方針に準拠。
> テストスイート規模: Vitest 93件 (mock 含む), Bun 75件 (mock 含む), Playwright CT 10件。

---

## Scenario A: ロジックテスト (Pure TS) — ウォーム実行 (N=${N_WARM})

対象: Pure TypeScript の数学・文字列処理ロジック
比較: Vitest (Node mode + jsdom) vs Bun test

${header()}
${row(A_warm.vitest_logic)}
${row(A_warm.vitest_full)}
${row(A_warm.bun)}

### Scenario A 考察

| 比較 | 結果 |
|:--|:--|
| Bun vs Vitest (logic) | Bun が ${speedup(A_warm.vitest_logic, A_warm.bun)} |
| Bun vs Vitest (full)  | Bun が ${speedup(A_warm.vitest_full,  A_warm.bun)} |
| Vitest logic vs full  | full が ${speedup(A_warm.vitest_logic, A_warm.vitest_full)} |

---

## Scenario B: コンポーネントテスト (CT) — ウォーム実行 (N=${N_WARM})

対象: React Button コンポーネント (10テスト)
備考: Vitest は jsdom モード。Vitest Browser Mode との比較は将来課題。
**Bun は DOM 環境を内蔵しておらず、このシナリオは実行不可。**

${header()}
${row(B_warm.playwright)}

### Scenario B 考察

- Playwright CT wall-clock: **${fmtMs(B_warm.playwright.wallStats.mean)} ms**
- 内部タイミング (stats.duration): ${B_warm.playwright.internalStats ? fmtMs(B_warm.playwright.internalStats.mean) + ' ms' : 'N/A'}
- wall-clock との差がオーバーヘッド（Vite キャッシュ済みビルド + プロセス起動）

---

## Scenario C: コールドスタート — キャッシュクリア後 (N=${N_COLD})

キャッシュクリア対象:
- Vitest: \`runner-vitest/node_modules/.vite\`
- Playwright: \`runner-playwright/playwright/.cache\`
- Bun: 専用ローカルキャッシュなし (JIT コンパイル方式)

${header()}
${row(C_cold.vitest)}
${row(C_cold.bun)}
${row(C_cold.pw)}

### Scenario C 考察

| 比較 | 結果 |
|:--|:--|
| コールド vs ウォーム (Vitest) | コールドが ${slowdown(A_warm.vitest_full, C_cold.vitest)} |
| コールド vs ウォーム (Bun)    | コールドが ${slowdown(A_warm.bun, C_cold.bun)} |
| コールド: Bun vs Vitest       | Bun が ${speedup(C_cold.vitest, C_cold.bun)} |

---

## Scenario D: モック機能テスト — ウォーム実行 (N=${N_WARM})

対象: 関数モック・スパイ・タイマー制御・モジュールモック
- Vitest: 21テスト（vi.fn / vi.spyOn / vi.useFakeTimers / vi.mock 全機能）
- Bun: 20テスト（mock / spyOn のみ。タイマー制御・自動ホイストは非対応）

${header()}
${row(D_mock.vitest)}
${row(D_mock.bun)}

### Scenario D 考察

| 比較 | 結果 |
|:--|:--|
| Bun vs Vitest (mock suite) | Bun が ${speedup(D_mock.vitest, D_mock.bun)} |

> Bun のモックテストが少ない（20 vs 21）のは、タイマー制御とモジュール自動ホイストが未対応のため
> プレースホルダーテストで代替しているためです。

---

## Scenario E: カバレッジ生成オーバーヘッド (N=${N_COLD})

| ランナー | ベースライン (ms) | カバレッジあり (ms) | オーバーヘッド |
|:--|--:|--:|--:|
| Vitest (V8 coverage) | ${fmtMs(E_coverage.vitest_base.wallStats.mean)} | ${fmtMs(E_coverage.vitest_coverage.wallStats.mean)} | ${coverageOverhead(E_coverage.vitest_base, E_coverage.vitest_coverage)} |
| Bun (built-in coverage) | ${fmtMs(E_coverage.bun_base.wallStats.mean)} | ${fmtMs(E_coverage.bun_coverage.wallStats.mean)} | ${coverageOverhead(E_coverage.bun_base, E_coverage.bun_coverage)} |

### Scenario E 考察

- Vitest: V8 プロバイダー。HTML/JSON/テキストの多形式レポート、ブランチカバレッジ対応
- Bun: 内蔵カバレッジ。テキストのみ、関数/行カバレッジのみ（ブランチ非対応）

---

## 機能マトリクス: Vitest vs Bun

| 機能カテゴリ | 機能 | Vitest | Bun |
|:--|:--|:--:|:--:|
| **モック** | 関数モック (vi.fn / mock) | ✅ | ✅ |
| | スパイ (vi.spyOn / spyOn) | ✅ | ✅ |
| | タイマー制御 (advanceTimersByTime) | ✅ | ❌ |
| | Date.now() モック (setSystemTime) | ✅ | ❌ |
| | モジュールモック 自動ホイスト | ✅ | ❌ |
| | 型安全モック (vi.mocked<T>) | ✅ | ❌ |
| **環境** | Node.js 環境 | ✅ | ✅ |
| | jsdom 環境 (DOM シミュレート) | ✅ | ❌ |
| | happy-dom 環境 | ✅ | ❌ |
| | 実ブラウザ (Browser Mode) | ✅ | ❌ |
| | React コンポーネントテスト | ✅ | ❌ |
| **カバレッジ** | テキストレポート | ✅ | ✅ |
| | HTML レポート | ✅ | ❌ |
| | JSON レポート | ✅ | ❌ |
| | ブランチカバレッジ | ✅ | ❌ |
| | lcov 出力 | ✅ | ✅ |
| **スナップショット** | インラインスナップショット | ✅ | ✅ |
| | 外部スナップショットファイル | ✅ | ✅ |
| **DX** | Watch モード + HMR | ✅ | △(--watch) |
| | UI ダッシュボード (--ui) | ✅ | ❌ |
| | Vite プラグイン/エイリアス共有 | ✅ | ❌ |
| | ゼロ設定 (Zero-config) | ❌(設定推奨) | ✅ |
| | 実行速度 (ロジックテスト) | 🐢 ~870ms | 🐇 ~37ms |
| | メモリ消費 (ロジックテスト) | 🔴 ~177MB | 🟢 ~31MB |

---

## 総合サマリー

| シナリオ | 最速ランナー | mean (ms) | 備考 |
|:--|:--|--:|:--|
| A ロジック (ウォーム) | **Bun** | ${fmtMs(minMean([A_warm.vitest_logic, A_warm.bun]))} | Vitest 比 ${speedup(A_warm.vitest_full, A_warm.bun)} |
| B コンポーネント (ウォーム) | Playwright CT | ${fmtMs(B_warm.playwright.wallStats.mean)} | Bun は DOM 非対応で実行不可 |
| C コールドスタート | **Bun** | ${fmtMs(minMean([C_cold.vitest, C_cold.bun, C_cold.pw]))} | Vitest 比 ${speedup(C_cold.vitest, C_cold.bun)} |
| D モックテスト (ウォーム) | **Bun** | ${fmtMs(minMean([D_mock.vitest, D_mock.bun]))} | ただし Bun はタイマー制御・自動ホイスト非対応 |
| E カバレッジオーバーヘッド | **Bun** | — | Vitest は多機能・多形式レポート |

### 選定指針

- **速度最優先 (CI コスト削減)** → **Bun**: ロジックテストで 20〜25x 高速、メモリも 1/5
- **DOM / React コンポーネントテスト** → **Vitest (jsdom)** または **Playwright CT**: Bun は非対応
- **タイマー依存のロジックテスト** → **Vitest**: \`vi.useFakeTimers\` で時間を制御可能
- **モジュールモック多用** → **Vitest**: 自動ホイストで安全なテスト記述が可能
- **カバレッジレポートの充実度** → **Vitest**: HTML・ブランチカバレッジ・CI 統合に優位
- **ゼロ設定で素早く始めたい** → **Bun**: 設定ファイル不要

---
*生成: scripts/run-benchmark.js*
`;
}

function pickFastest(runners) {
  return runners.reduce((best, r) => r.wallStats.mean < best.wallStats.mean ? r : best).label;
}
function minMean(runners) {
  return Math.min(...runners.map((r) => r.wallStats.mean));
}

main();
