/**
 * Vitest モック機能ショーケース
 * Bun との比較において Vitest が優位な機能を網羅する
 */
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

// ─────────────────────────────────────────────────────────────────────────────
// vi.mock() — ファイルトップへの自動ホイスト
// import 宣言より前に実行されることが保証される
// ─────────────────────────────────────────────────────────────────────────────
vi.mock("@benchmark/shared-logic/math", () => ({
  add:      vi.fn().mockReturnValue(999),
  subtract: vi.fn().mockReturnValue(0),
  multiply: vi.fn().mockImplementation((a: number, b: number) => a * b * 10),
  divide:   vi.fn().mockReturnValue(1),
  factorial:vi.fn().mockReturnValue(1),
  fibonacci:vi.fn().mockReturnValue(0),
  isPrime:  vi.fn().mockReturnValue(true),
  clamp:    vi.fn().mockImplementation((v: number) => v),
  sum:      vi.fn().mockReturnValue(0),
  average:  vi.fn().mockReturnValue(0),
  gcd:      vi.fn().mockReturnValue(1),
  lcm:      vi.fn().mockReturnValue(1),
}));

// ─────────────────────────────────────────────────────────────────────────────
// 1. vi.fn() — 基本モック
// ─────────────────────────────────────────────────────────────────────────────
describe("vi.fn() 基本モック", () => {
  it("呼び出し回数を記録する", () => {
    const fn = vi.fn();
    fn(); fn(); fn();
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("戻り値を設定できる", () => {
    const fn = vi.fn().mockReturnValue("mocked");
    expect(fn()).toBe("mocked");
  });

  it("実装を差し替えられる", () => {
    const fn = vi.fn().mockImplementation((x: number) => x * 2);
    expect(fn(5)).toBe(10);
  });

  it("呼び出し引数を検証できる", () => {
    const fn = vi.fn();
    fn("hello", 42);
    expect(fn).toHaveBeenCalledWith("hello", 42);
  });

  it("mockReturnValueOnce で呼び出しごとに異なる値", () => {
    const fn = vi.fn()
      .mockReturnValueOnce(1)
      .mockReturnValueOnce(2)
      .mockReturnValue(99);
    expect(fn()).toBe(1);
    expect(fn()).toBe(2);
    expect(fn()).toBe(99);
  });

  it("mockResolvedValue で Promise を返す", async () => {
    const fn = vi.fn().mockResolvedValue({ data: "ok" });
    await expect(fn()).resolves.toEqual({ data: "ok" });
  });

  it("mockRejectedValue でエラーを返す", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("fail"));
    await expect(fn()).rejects.toThrow("fail");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. vi.spyOn() — スパイ
// ─────────────────────────────────────────────────────────────────────────────
describe("vi.spyOn() スパイ", () => {
  const service = {
    greet: (name: string) => `Hello, ${name}!`,
    calc:  (a: number, b: number) => a + b,
    log:   (msg: string) => msg,
  };

  afterEach(() => vi.restoreAllMocks());

  it("元の実装を保持しつつ呼び出しを追跡する", () => {
    const spy = vi.spyOn(service, "greet");
    expect(service.greet("World")).toBe("Hello, World!");
    expect(spy).toHaveBeenCalledWith("World");
    expect(spy).toHaveReturnedWith("Hello, World!");
  });

  it("実装を上書きできる", () => {
    vi.spyOn(service, "greet").mockReturnValue("Hi!");
    expect(service.greet("anyone")).toBe("Hi!");
  });

  it("console メソッドをスパイできる", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    console.warn("test warning");
    expect(spy).toHaveBeenCalledWith("test warning");
  });

  it("mockRestore で元の実装に戻る", () => {
    const spy = vi.spyOn(service, "calc").mockReturnValue(-1);
    expect(service.calc(1, 2)).toBe(-1);
    spy.mockRestore();
    expect(service.calc(1, 2)).toBe(3);
  });

  it("呼び出し回数をリセットできる", () => {
    const spy = vi.spyOn(service, "log");
    service.log("a"); service.log("b");
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockReset();
    expect(spy).toHaveBeenCalledTimes(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. vi.useFakeTimers() — タイムコントロール (Bun には相当機能なし)
// ─────────────────────────────────────────────────────────────────────────────
describe("vi.useFakeTimers() タイムコントロール [Vitest 専用]", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("advanceTimersByTime で setTimeout を即時実行", () => {
    const fn = vi.fn();
    setTimeout(fn, 1000);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("setInterval を任意の回数だけ進められる", () => {
    const fn = vi.fn();
    setInterval(fn, 500);
    vi.advanceTimersByTime(2500);
    expect(fn).toHaveBeenCalledTimes(5);
  });

  it("runAllTimers ですべてのキュー済みタイマーを実行", () => {
    const fns = [vi.fn(), vi.fn(), vi.fn()];
    setTimeout(fns[0], 100);
    setTimeout(fns[1], 5000);
    setTimeout(fns[2], 99999);
    vi.runAllTimers();
    fns.forEach(fn => expect(fn).toHaveBeenCalledTimes(1));
  });

  it("setSystemTime で Date.now() を制御できる", () => {
    vi.setSystemTime(new Date("2030-01-01T00:00:00Z"));
    expect(new Date().getFullYear()).toBe(2030);
    expect(Date.now()).toBe(new Date("2030-01-01T00:00:00Z").getTime());
  });

  it("Promise + タイマーの組み合わせ制御", async () => {
    const fn = vi.fn();
    const delay = (ms: number) =>
      new Promise<void>(resolve => setTimeout(() => { fn(); resolve(); }, ms));
    const promise = delay(5000);
    vi.advanceTimersByTime(5000);
    await promise;
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. vi.mock() + vi.mocked() — モジュールモック（自動ホイスト）
// ─────────────────────────────────────────────────────────────────────────────
describe("vi.mock() モジュールモック [Vitest 専用: 自動ホイスト]", () => {
  it("import 後のモジュールが差し替えられている", async () => {
    const { add } = await import("@benchmark/shared-logic/math");
    expect(add(1, 2)).toBe(999); // モック値
  });

  it("vi.mocked() で型安全なモック操作", async () => {
    const { add } = await import("@benchmark/shared-logic/math");
    vi.mocked(add).mockReturnValueOnce(-1);
    expect(add(0, 0)).toBe(-1);
    expect(add(0, 0)).toBe(999); // デフォルトに戻る
  });

  it("multiply は mockImplementation で実装が設定されている", async () => {
    const { multiply } = await import("@benchmark/shared-logic/math");
    expect(multiply(3, 4)).toBe(120); // 3 * 4 * 10
  });

  it("モック呼び出し履歴を確認できる", async () => {
    const { add } = await import("@benchmark/shared-logic/math");
    vi.mocked(add).mockClear();
    add(10, 20); add(30, 40);
    expect(vi.mocked(add).mock.calls).toEqual([[10, 20], [30, 40]]);
  });
});
