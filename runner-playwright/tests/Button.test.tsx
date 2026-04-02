import { test, expect } from "@playwright/experimental-ct-react";
import { Button } from "@benchmark/shared-components/Button";

test.describe("Button コンポーネント (Playwright CT)", () => {
  test("ラベルが表示される", async ({ mount }) => {
    const component = await mount(<Button label="クリック" />);
    await expect(component).toContainText("クリック");
  });

  test("クリックハンドラが呼ばれる", async ({ mount }) => {
    let clicked = false;
    const component = await mount(
      <Button label="クリック" onClick={() => { clicked = true; }} />
    );
    await component.click();
    expect(clicked).toBe(true);
  });

  test("disabledのときクリックできない", async ({ mount }) => {
    const component = await mount(<Button label="無効" disabled />);
    await expect(component).toBeDisabled();
  });

  test("loadingのとき「Loading...」が表示される", async ({ mount }) => {
    const component = await mount(<Button label="送信" loading />);
    await expect(component).toContainText("Loading...");
  });

  test("loadingのときボタンが無効化される", async ({ mount }) => {
    const component = await mount(<Button label="送信" loading />);
    await expect(component).toBeDisabled();
  });

  test("primaryバリアントが適用される", async ({ mount }) => {
    const component = await mount(<Button label="プライマリ" variant="primary" />);
    await expect(component).toHaveAttribute("data-variant", "primary");
  });

  test("dangerバリアントが適用される", async ({ mount }) => {
    const component = await mount(<Button label="危険" variant="danger" />);
    await expect(component).toHaveAttribute("data-variant", "danger");
  });

  test("lgサイズが適用される", async ({ mount }) => {
    const component = await mount(<Button label="大" size="lg" />);
    await expect(component).toHaveAttribute("data-size", "lg");
  });

  test("aria-busyがloading状態に連動する", async ({ mount }) => {
    const component = await mount(<Button label="送信" loading />);
    await expect(component).toHaveAttribute("aria-busy", "true");
  });

  test("スナップショットテスト (primary)", async ({ mount }) => {
    const component = await mount(<Button label="スナップショット" variant="primary" size="md" />);
    await expect(component).toHaveScreenshot("button-primary-md.png");
  });
});
