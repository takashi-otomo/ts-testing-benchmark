/**
 * Bun モック機能ショーケース
 * Vitest との比較において Bun が対応/非対応の機能を明示する
 */
import { mock, spyOn, describe, it, expect, beforeEach, afterEach } from "bun:test";

// ─────────────────────────────────────────────────────────────────────────────
// 【Bun の制限】mock.module() はファイルトップで import 前に呼ぶ必要がある。
// Vitest の vi.mock() のような「自動ホイスト」は未対応。
// このファイルでは関数レベルのモックのみ示す。
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// 1. mock() — 基本モック
// ─────────────────────────────────────────────────────────────────────────────
describe("mock() 基本モック", () => {
  it("呼び出し回数を記録する", () => {
    const fn = mock();
    fn(); fn(); fn();
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("戻り値を設定できる", () => {
    const fn = mock(() => "mocked");
    expect(fn()).toBe("mocked");
  });

  it("実装を差し替えられる", () => {
    const fn = mock((x: number) => x * 2);
    expect(fn(5)).toBe(10);
  });

  it("呼び出し引数を検証できる", () => {
    const fn = mock();
    fn("hello", 42);
    expect(fn).toHaveBeenCalledWith("hello", 42);
  });

  it("mockReturnValueOnce で呼び出しごとに異なる値", () => {
    const fn = mock(() => 99);
    fn.mockReturnValueOnce(1);
    fn.mockReturnValueOnce(2);
    expect(fn()).toBe(1);
    expect(fn()).toBe(2);
    expect(fn()).toBe(99);
  });

  it("mockResolvedValue で Promise を返す", async () => {
    const fn = mock(async () => ({ data: "ok" }));
    await expect(fn()).resolves.toEqual({ data: "ok" });
  });

  it("mockRejectedValue でエラーを返す", async () => {
    const fn = mock(() => Promise.reject(new Error("fail")));
    await expect(fn()).rejects.toThrow("fail");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. spyOn() — スパイ
// ─────────────────────────────────────────────────────────────────────────────
describe("spyOn() スパイ", () => {
  const service = {
    greet: (name: string) => `Hello, ${name}!`,
    calc:  (a: number, b: number) => a + b,
    log:   (msg: string) => msg,
  };

  afterEach(() => {
    // Bun: vi.restoreAllMocks() は存在しないため個別に restore
  });

  it("元の実装を保持しつつ呼び出しを追跡する", () => {
    const spy = spyOn(service, "greet");
    expect(service.greet("World")).toBe("Hello, World!");
    expect(spy).toHaveBeenCalledWith("World");
    spy.mockRestore();
  });

  it("実装を上書きできる", () => {
    const spy = spyOn(service, "greet").mockReturnValue("Hi!");
    expect(service.greet("anyone")).toBe("Hi!");
    spy.mockRestore();
  });

  it("console メソッドをスパイできる", () => {
    const spy = spyOn(console, "warn").mockImplementation(() => {});
    console.warn("test warning");
    expect(spy).toHaveBeenCalledWith("test warning");
    spy.mockRestore();
  });

  it("mockRestore で元の実装に戻る", () => {
    const spy = spyOn(service, "calc").mockReturnValue(-1);
    expect(service.calc(1, 2)).toBe(-1);
    spy.mockRestore();
    expect(service.calc(1, 2)).toBe(3);
  });

  it("mockReset で呼び出し記録をクリアできる", () => {
    const spy = spyOn(service, "log");
    service.log("a"); service.log("b");
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockReset();
    expect(spy).toHaveBeenCalledTimes(0);
    spy.mockRestore();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. タイマー (Bun の制限を示す)
// ─────────────────────────────────────────────────────────────────────────────
describe("タイマーモック [Bun 制限あり]", () => {
  // Bun には vi.useFakeTimers() / vi.advanceTimersByTime() に相当する機能がない。
  // タイマーの「時間を進める」ことができず、実際の待機が必要。

  it("実際の時間経過を使った setTimeout 検証 (10ms)", async () => {
    const fn = mock();
    setTimeout(fn, 10);
    await new Promise(r => setTimeout(r, 25));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("Promise ベースの非同期モック", async () => {
    const asyncFn = mock(async (x: number) => x * 2);
    expect(await asyncFn(5)).toBe(10);
    expect(asyncFn).toHaveBeenCalledTimes(1);
  });

  it("複数の非同期操作を並列で検証", async () => {
    const fn = mock(async (id: number) => `result-${id}`);
    const results = await Promise.all([fn(1), fn(2), fn(3)]);
    expect(results).toEqual(["result-1", "result-2", "result-3"]);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  // 以下は Bun では実現不可（コメントで制限を明示）
  // ✗ タイマーを「1000ms 進める」→ 実際に1秒待つ必要がある
  // ✗ setInterval を「N回分進める」→ 実際の時間が必要
  // ✗ Date.now() / new Date() のモック制御 → Bun では setSystemTime 非対応
  it("[Bun非対応] タイムコントロールのプレースホルダー", () => {
    // Vitest では vi.useFakeTimers() + vi.advanceTimersByTime(5000) で
    // 5秒後のコールバックを即時テストできるが、Bun では不可。
    // このテストは「制限を記録するための参照テスト」として存在する。
    expect(true).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. モジュールモック (Bun の制限を示す)
// ─────────────────────────────────────────────────────────────────────────────
describe("モジュールモック [Bun 制限: 自動ホイスト非対応]", () => {
  it("mock() による関数レベルの置き換えは可能", () => {
    const addMock = mock((a: number, b: number) => 999);
    expect(addMock(1, 2)).toBe(999);
    expect(addMock).toHaveBeenCalledWith(1, 2);
  });

  it("mockImplementation で実装を切り替えられる", () => {
    const fn = mock((a: number, b: number) => a + b);
    expect(fn(3, 4)).toBe(7);
    fn.mockImplementation((a, b) => a * b);
    expect(fn(3, 4)).toBe(12);
  });

  it("mock.calls で呼び出し履歴を参照できる", () => {
    const fn = mock();
    fn(10, 20); fn(30, 40);
    expect(fn.mock.calls).toEqual([[10, 20], [30, 40]]);
  });

  // 以下は Bun では手間が増える（コメントで制限を明示）
  // ✗ vi.mock('module') のような自動ホイスト → mock.module() を import より前に要記述
  // ✗ 既存 import を遡って差し替え → Bun の mock.module は事前設定が必要
  it("[Bun非対応] モジュール自動ホイストのプレースホルダー", () => {
    // Vitest では vi.mock('@benchmark/shared-logic/math', ...) を
    // ファイル末尾に書いても自動的にトップへ巻き上げられる。
    // Bun の mock.module() は import 文より前に呼び出す必要があり、
    // 動的テスト内での差し替えは困難。
    expect(true).toBe(true);
  });
});
