import { describe, it, expect } from "bun:test";
import {
  capitalize,
  camelToKebab,
  kebabToCamel,
  isPalindrome,
  wordCount,
  truncate,
  countOccurrences,
  slugify,
  reverseWords,
  extractNumbers,
} from "../../shared-logic/src/string";

describe("capitalize", () => {
  it("最初の文字を大文字にする", () => {
    expect(capitalize("hello")).toBe("Hello");
  });
  it("残りの文字を小文字にする", () => {
    expect(capitalize("HELLO")).toBe("Hello");
  });
  it("空文字列はそのまま返す", () => {
    expect(capitalize("")).toBe("");
  });
});

describe("camelToKebab", () => {
  it("キャメルケースをケバブケースに変換", () => {
    expect(camelToKebab("helloWorld")).toBe("hello-world");
  });
  it("複数の大文字", () => {
    expect(camelToKebab("myVariableName")).toBe("my-variable-name");
  });
});

describe("kebabToCamel", () => {
  it("ケバブケースをキャメルケースに変換", () => {
    expect(kebabToCamel("hello-world")).toBe("helloWorld");
  });
  it("複数のハイフン", () => {
    expect(kebabToCamel("my-variable-name")).toBe("myVariableName");
  });
});

describe("isPalindrome", () => {
  it("回文を正しく判定する", () => {
    expect(isPalindrome("racecar")).toBe(true);
  });
  it("回文でない文字列を正しく判定する", () => {
    expect(isPalindrome("hello")).toBe(false);
  });
  it("スペースや記号を無視する", () => {
    expect(isPalindrome("A man a plan a canal Panama")).toBe(true);
  });
});

describe("wordCount", () => {
  it("単語数を数える", () => {
    expect(wordCount("hello world")).toBe(2);
  });
  it("空文字列は0を返す", () => {
    expect(wordCount("")).toBe(0);
  });
  it("複数のスペースを無視する", () => {
    expect(wordCount("  hello   world  ")).toBe(2);
  });
});

describe("truncate", () => {
  it("長い文字列を切り詰める", () => {
    expect(truncate("Hello, World!", 8)).toBe("Hello...");
  });
  it("短い文字列はそのまま返す", () => {
    expect(truncate("Hi", 10)).toBe("Hi");
  });
  it("カスタムsuffixを使う", () => {
    expect(truncate("Hello, World!", 8, "…")).toBe("Hello, …");
  });
});

describe("countOccurrences", () => {
  it("出現回数を数える", () => {
    expect(countOccurrences("hello world hello", "hello")).toBe(2);
  });
  it("見つからない場合は0を返す", () => {
    expect(countOccurrences("hello", "xyz")).toBe(0);
  });
});

describe("slugify", () => {
  it("文字列をslug化する", () => {
    expect(slugify("Hello World")).toBe("hello-world");
  });
  it("特殊文字を除去する", () => {
    expect(slugify("Hello, World!")).toBe("hello-world");
  });
  it("複数のスペースを単一ハイフンにする", () => {
    expect(slugify("  Hello   World  ")).toBe("hello-world");
  });
});

describe("reverseWords", () => {
  it("単語の順序を逆にする", () => {
    expect(reverseWords("hello world")).toBe("world hello");
  });
  it("3単語以上の場合", () => {
    expect(reverseWords("one two three")).toBe("three two one");
  });
});

describe("extractNumbers", () => {
  it("文字列から数値を抽出する", () => {
    expect(extractNumbers("I have 3 cats and 2 dogs")).toEqual([3, 2]);
  });
  it("数値がない場合は空配列を返す", () => {
    expect(extractNumbers("no numbers here")).toEqual([]);
  });
  it("負の数も抽出する", () => {
    expect(extractNumbers("temperature is -5 degrees")).toEqual([-5]);
  });
});
