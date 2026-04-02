import { describe, it, expect } from "bun:test";
import {
  add,
  subtract,
  multiply,
  divide,
  factorial,
  fibonacci,
  isPrime,
  clamp,
  sum,
  average,
  gcd,
  lcm,
} from "../../shared-logic/src/math";

describe("add", () => {
  it("正の数同士を加算する", () => {
    expect(add(2, 3)).toBe(5);
  });
  it("負の数を加算する", () => {
    expect(add(-1, 1)).toBe(0);
  });
  it("小数を加算する", () => {
    expect(add(0.1, 0.2)).toBeCloseTo(0.3);
  });
});

describe("subtract", () => {
  it("基本的な減算", () => {
    expect(subtract(10, 4)).toBe(6);
  });
  it("負の結果になる減算", () => {
    expect(subtract(3, 10)).toBe(-7);
  });
});

describe("multiply", () => {
  it("正の数の掛け算", () => {
    expect(multiply(3, 4)).toBe(12);
  });
  it("ゼロを掛けると0になる", () => {
    expect(multiply(100, 0)).toBe(0);
  });
  it("負の数の掛け算", () => {
    expect(multiply(-3, 4)).toBe(-12);
  });
});

describe("divide", () => {
  it("基本的な割り算", () => {
    expect(divide(10, 2)).toBe(5);
  });
  it("ゼロ除算はエラーになる", () => {
    expect(() => divide(10, 0)).toThrow("Division by zero");
  });
  it("小数の結果", () => {
    expect(divide(1, 3)).toBeCloseTo(0.333);
  });
});

describe("factorial", () => {
  it("0の階乗は1", () => {
    expect(factorial(0)).toBe(1);
  });
  it("1の階乗は1", () => {
    expect(factorial(1)).toBe(1);
  });
  it("5の階乗は120", () => {
    expect(factorial(5)).toBe(120);
  });
  it("10の階乗", () => {
    expect(factorial(10)).toBe(3628800);
  });
  it("負の数はエラー", () => {
    expect(() => factorial(-1)).toThrow();
  });
});

describe("fibonacci", () => {
  it("fibonacci(0) = 0", () => {
    expect(fibonacci(0)).toBe(0);
  });
  it("fibonacci(1) = 1", () => {
    expect(fibonacci(1)).toBe(1);
  });
  it("fibonacci(10) = 55", () => {
    expect(fibonacci(10)).toBe(55);
  });
  it("fibonacci(20) = 6765", () => {
    expect(fibonacci(20)).toBe(6765);
  });
  it("負のインデックスはエラー", () => {
    expect(() => fibonacci(-1)).toThrow();
  });
});

describe("isPrime", () => {
  it("2は素数", () => {
    expect(isPrime(2)).toBe(true);
  });
  it("1は素数でない", () => {
    expect(isPrime(1)).toBe(false);
  });
  it("17は素数", () => {
    expect(isPrime(17)).toBe(true);
  });
  it("4は素数でない", () => {
    expect(isPrime(4)).toBe(false);
  });
  it("100以下の素数の数を確認", () => {
    const primes = Array.from({ length: 100 }, (_, i) => i + 1).filter(isPrime);
    expect(primes.length).toBe(25);
  });
});

describe("clamp", () => {
  it("範囲内の値はそのまま返す", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });
  it("最小値を下回る場合は最小値を返す", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });
  it("最大値を超える場合は最大値を返す", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });
});

describe("sum", () => {
  it("配列の合計を計算する", () => {
    expect(sum([1, 2, 3, 4, 5])).toBe(15);
  });
  it("空配列は0を返す", () => {
    expect(sum([])).toBe(0);
  });
});

describe("average", () => {
  it("平均値を計算する", () => {
    expect(average([1, 2, 3, 4, 5])).toBe(3);
  });
  it("空配列はエラー", () => {
    expect(() => average([])).toThrow();
  });
});

describe("gcd", () => {
  it("12と8のGCDは4", () => {
    expect(gcd(12, 8)).toBe(4);
  });
  it("素数同士のGCDは1", () => {
    expect(gcd(7, 13)).toBe(1);
  });
});

describe("lcm", () => {
  it("4と6のLCMは12", () => {
    expect(lcm(4, 6)).toBe(12);
  });
});
