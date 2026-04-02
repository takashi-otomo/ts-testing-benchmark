import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    reporters: ["verbose"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      // Vite root 外のファイルを計測するため reportsDirectory のみ指定
      // include は実行時にインポートされたファイルを自動収集
    },
  },
  resolve: {
    alias: {
      "@benchmark/shared-logic": path.resolve(__dirname, "../shared-logic/src"),
      "@benchmark/shared-components": path.resolve(__dirname, "../shared-components/src"),
    },
  },
});
