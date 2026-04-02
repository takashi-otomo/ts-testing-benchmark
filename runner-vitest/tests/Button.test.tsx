import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "@benchmark/shared-components/Button";

describe("Button コンポーネント", () => {
  it("ラベルが表示される", () => {
    render(<Button label="クリック" />);
    expect(screen.getByText("クリック")).toBeInTheDocument();
  });

  it("data-testidが設定されている", () => {
    render(<Button label="テスト" />);
    expect(screen.getByTestId("button")).toBeInTheDocument();
  });

  it("クリックハンドラが呼ばれる", () => {
    const onClick = vi.fn();
    render(<Button label="クリック" onClick={onClick} />);
    fireEvent.click(screen.getByTestId("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("disabledのときクリックできない", () => {
    const onClick = vi.fn();
    render(<Button label="クリック" disabled onClick={onClick} />);
    const button = screen.getByTestId("button");
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("loadingのとき「Loading...」が表示される", () => {
    render(<Button label="送信" loading />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("loadingのときボタンが無効化される", () => {
    render(<Button label="送信" loading />);
    expect(screen.getByTestId("button")).toBeDisabled();
  });

  it("variantがdata属性に反映される", () => {
    render(<Button label="危険" variant="danger" />);
    expect(screen.getByTestId("button")).toHaveAttribute("data-variant", "danger");
  });

  it("sizeがdata属性に反映される", () => {
    render(<Button label="大きい" size="lg" />);
    expect(screen.getByTestId("button")).toHaveAttribute("data-size", "lg");
  });

  it("デフォルトはprimary variant", () => {
    render(<Button label="デフォルト" />);
    expect(screen.getByTestId("button")).toHaveAttribute("data-variant", "primary");
  });

  it("aria-busyがloading状態に連動する", () => {
    render(<Button label="送信" loading />);
    expect(screen.getByTestId("button")).toHaveAttribute("aria-busy", "true");
  });
});
