import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        ".next/",
        "vitest.setup.ts",
        "**/*.config.{js,ts,mjs,cjs}",
        "**/types/**",
        "**/__tests__/**",
        "next.config.*",
        "tailwind.config.*",
        "postcss.config.*",
        "eslint.config.*",
        "tsconfig.json",
        "package.json",
        "pnpm-lock.yaml",
      ],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
