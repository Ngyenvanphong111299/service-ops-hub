import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Integration suite: vitest run --config vitest.integration.config.ts
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globals: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});